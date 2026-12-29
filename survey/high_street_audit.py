"""Run from the repo with python3 survey/high_street_audit.py [--sync]."""
import csv
import json
import sys
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
register = root / 'docs/high-street/register.csv'
stages = ['address', 'occupant', 'shop_photo', 'building_photo', 'geometry',
          'today', 'today_review', 'future', 'future_review']
fields = ['id', 'scope', 'address_hint', 'business_hint', 'wall_ids', *stages,
          'verified_address', 'verified_use', 'evidence', 'updated', 'next_step']
states = {'todo', 'active', 'blocked', 'done', 'na'}


def read(path):
    return json.loads((root / path).read_text())


def candidates():
    details = read('survey/business-details.json')['businesses']
    directory = read('public/businesses.json')['businesses']
    walls = {f"{photo:02}-{edge.replace('.', '-')}" for edge, photo, *_ in read('survey/frontages.json')}
    used = set()
    for row in directory:
        key, address = row['id'], row.get('address', '')
        fronts = [f for f, *_ in details[key].get('fronts', []) if f in walls]
        if 'high street' in address.lower():
            scope = 'High Street'
        elif fronts or not details[key].get('fronts'):
            scope = 'Check boundary'
        else:
            continue
        used.update(fronts)
        if scope == 'High Street':
            fronts.extend(f for f, *_ in details[key].get('fronts', []) if f.startswith('side-'))
        yield key, scope, address, row['name'], '|'.join(fronts)
    for wall in sorted(walls - used):
        yield 'wall-' + wall, 'Unmatched wall', '', '', wall


def main(sync):
    rows = {}
    if register.exists():
        with register.open(encoding='utf-8-sig', newline='') as file:
            reader = csv.DictReader(file)
            if reader.fieldnames != fields:
                raise ValueError('Unexpected register header')
            for row in reader:
                key = row['id']
                if not key or key in rows or None in row or None in row.values():
                    raise ValueError(f'Invalid or duplicate record {key}')
                for stage in stages:
                    if row[stage] not in states:
                        raise ValueError(f'{key} has invalid {stage}')
                if any(row[s] != 'todo' for s in stages) and not (row['evidence'] and row['updated']):
                    raise ValueError(f'{key} needs dated evidence or a reason')
                if any(row[s] in ('active', 'done') for s in stages[-2:]) and row['today_review'] != 'done':
                    raise ValueError(f'{key} needs Today review first')
                rows[key] = row
    missing = []
    for key, scope, address, name, walls in candidates():
        if key in rows:
            old = rows[key]
            if (old['address_hint'], old['business_hint'], old['wall_ids']) != (address, name, walls):
                print('Review changed directory entry:', key, address, name, walls)
            continue
        missing.append(key)
        rows[key] = dict(id=key, scope=scope, address_hint=address, business_hint=name, wall_ids=walls,
                         **dict.fromkeys(stages, 'todo'), next_step={
                             'High Street': 'Verify address and unit boundaries',
                             'Check boundary': 'Confirm street and entrance',
                             'Unmatched wall': 'Identify premises or link to a return wall'
                         }[scope])
    if missing and not sync:
        sys.exit(f'{len(missing)} new records. Run with --sync to append.')
    if missing:
        with register.open('a', encoding='utf-8', newline='') as file:
            writer = csv.DictWriter(file, fieldnames=fields, lineterminator='\n')
            if file.tell() == 0:
                writer.writeheader()
            writer.writerows(rows[key] for key in missing)
    print(len(rows), 'review records', dict(Counter(r['scope'] for r in rows.values())))
    for stage in stages:
        print(stage, dict(Counter(r[stage] for r in rows.values())))


if __name__ == '__main__':
    main('--sync' in sys.argv)
