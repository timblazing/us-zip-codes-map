'use client';

import { Map, Source, Layer } from '@vis.gl/react-maplibre';
import { useState, useCallback, useEffect } from 'react';
import { Protocol } from 'pmtiles';
import maplibregl from 'maplibre-gl';

const mapStyle =
  'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

export function ZipCodeMap() {
  const [firstLabelLayer, setFirstLabelLayer] = useState<string | undefined>();
  const [protocolRegistered, setProtocolRegistered] = useState(false);

  // Register PMTiles protocol
  useEffect(() => {
    if (!protocolRegistered) {
      const protocol = new Protocol();
      maplibregl.addProtocol('pmtiles', protocol.tile);
      setProtocolRegistered(true);
      console.log('PMTiles protocol registered');
    }
  }, [protocolRegistered]);

  const onMapLoad = useCallback((evt: any) => {
    const map = evt.target;
    const layers = map.getStyle().layers;
    const firstLabel = layers.find((layer: any) => layer.type === 'symbol');
    if (firstLabel) {
      setFirstLabelLayer(firstLabel.id);
      console.log('First label layer found:', firstLabel.id);
    }
  }, []);

  return (
    <div className="w-full h-screen">
      <Map
        mapStyle={mapStyle}
        initialViewState={{
          longitude: -97.5,
          latitude: 35.5,
          zoom: 10,
        }}
        onLoad={onMapLoad}
      >
        <Source 
          id="us-zips" 
          type="vector"
          url="pmtiles:///us_zctas.pmtiles"
        >
          <Layer
            id="zip-boundaries"
            type="fill"
            source-layer="zipcodes"
            beforeId={firstLabelLayer}
            minzoom={9}
            paint={{
              'fill-color': ['get', 'color'],
              'fill-opacity': 0.15,
              'fill-outline-color': 'black',
            }}
          />
          <Layer
            id="zip-labels"
            type="symbol"
            source-layer="zipcodes"
            minzoom={9}
            layout={{
              'text-field': ['get', 'ZCTA5CE20'],
              'text-size': 12,
            }}
            paint={{
              'text-color': 'black',
              'text-halo-color': '#fff',
              'text-halo-width': 1,
            }}
          />
        </Source>
      </Map>
    </div>
  );
}