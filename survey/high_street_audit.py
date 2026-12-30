"""Run from the repo with python3 survey/high_street_audit.py [--sync] [--field-list]."""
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
        fronts.extend(f for f, *_ in details[key].get('fronts', []) if f.startswith(('middle-', 'middlerow')))
        if 'high street' in address.lower():
            scope = 'High Street'
        elif fronts or not details[key].get('fronts'):
            scope = 'Check boundary'
        else:
            continue
        used.update(fronts)
        if scope == 'High Street':
            fronts.extend(f for f, *_ in details[key].get('fronts', []) if f.startswith(('side-', 'church-', 'highst')))
        yield key, scope, address, row['name'], '|'.join(fronts)
    for wall in sorted(walls - used):
        yield 'wall-' + wall, 'Unmatched wall', '', '', wall


def check_sources(rows):
    ids = set()
    with register.with_name('sources.csv').open(newline='', encoding='utf-8-sig') as file:
        for source in csv.DictReader(file):
            key = source['source_id']
            if not key or key in ids:
                raise ValueError(f'Duplicate or empty source ID {key}')
            ids.add(key)
            path = source['url_or_file']
            if path.startswith('public/') and not (root / path).is_file():
                raise ValueError(f'{key} missing file {path}')
    for key, row in rows.items():
        evidence = row.get('evidence')
        if not evidence:
            continue
        if row['scope'] == 'Linked panel':
            missing = set(evidence.removeprefix('See ').split(' and ')) - rows.keys()
        else:
            missing = set(evidence.split('|')) - ids
        if missing:
            raise ValueError(f'{key} missing references {missing}')


def field_list(rows):
    import re

    def order(row):
        number = re.match(r'\d+', row['address_hint'])
        return (int(number[0]) if number else 999, row['address_hint'], row['id'])

    lines = ['# High Street field checklist', '',
             'Generated from [the register](register.csv) with `python3 survey/high_street_audit.py --field-list`.', '',
             'Address and business names are search hints. Check signs and door numbers on site. '
             'For each stop photograph the whole shop straight on, the building from paving to roof with both neighbours, '
             'then each approach. Include side doors and returns. Record the capture date, photographer, address and '
             'permission to adapt and publish. Avoid identifiable passers-by. One block view can cover several records.', '']
    for heading, scopes in [('High Street', ('High Street',)), ('Boundary and adjoining streets', ('Check boundary',)),
                            ('Unassigned panels', ('Unmatched wall',))]:
        lines.extend(['## ' + heading, '', '| Address or panel | Business hint | Today | Check |',
                      '| --- | --- | --- | --- |'])
        for row in sorted(rows.values(), key=order):
            if row['scope'] not in scopes or row['today_review'] in ('na', 'done'):
                continue
            state = {'done': 'Updated, check on site', 'active': 'Partial model, photo needed',
                     'blocked': 'Entrance unconfirmed'}.get(row['today'], 'Awaiting evidence')
            label = row['address_hint'] or row['wall_ids'].replace('|', ', ') or row['id']
            lines.append(f"| {label} | {row['business_hint']} | {state} | {row['next_step']} |")
        lines.append('')
    register.with_name('PHOTO-REQUESTS.md').write_text('\n'.join(lines), encoding='utf-8')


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
            if old['wall_ids'] != walls or (not key.startswith('wall-') and
                    (old['address_hint'], old['business_hint']) != (address, name)):
                print('Review changed directory entry:', key, address, name, walls)
            continue
        missing.append(key)
        rows[key] = dict(id=key, scope=scope, address_hint=address, business_hint=name, wall_ids=walls,
                         **dict.fromkeys(stages, 'todo'), next_step={
                             'High Street': 'Verify address and unit boundaries',
                             'Check boundary': 'Confirm street and entrance',
                             'Unmatched wall': 'Identify premises or link to a return wall'
                         }[scope])
    check_sources(rows)
    if '--field-list' in sys.argv:
        field_list(rows)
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
