"""Local survey corrections shared by the mesh, wall projections and walking map."""

def corrected(buildings):
    # OSM ways 444769365 and 444769366 leave a slot between 27 and 25
    # High Street. Panorama 43 shows a continuous white facade and the DSM
    # shows a ~7.5 m roof back to the outbuilding. Keep edge 3 facing the
    # street and use the neighbours' actual vertices for the shared walls.
    outlines=dict(buildings)
    west=outlines['444769365']
    east=outlines['444769366']
    rear=outlines['444769363']
    if len(west)!=4 or len(east)!=7 or east[-1]!=rear[2]:
        raise ValueError('Recheck High Street 25–27 against the new survey')
    corner=[a+.42*(b-a) for a,b in zip(rear[1],rear[2])]
    outlines['444769365']=[corner,*west[1:],east[1],east[0],east[-1]]
    return [(osm,outlines[osm] if osm=='444769365' else ring) for osm,ring in buildings]
