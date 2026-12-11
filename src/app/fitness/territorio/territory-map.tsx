'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import type { Bounds, Territory } from '@/lib/territory-activity';
import type { TrackPoint } from '@/lib/running-territory';
import styles from './territory.module.css';

type Props = {
  areas: Territory[]; selected: string | null; track: TrackPoint[];
  locate: TrackPoint | null; onBounds: (bounds: Bounds) => void;
  onSelect: (id: string) => void; onError: () => void;
};

export function TerritoryMap({ areas, selected, track, locate, onBounds, onSelect, onError }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const [tilesUnavailable,setTilesUnavailable] = useState(false);
  const kit = useRef<{ library: typeof Leaflet; map: Leaflet.Map; areas: Leaflet.LayerGroup;
    route: Leaflet.Polyline; position: Leaflet.CircleMarker; centered: boolean } | null>(null);
  const latest = useRef({areas,selected,track,locate,onBounds,onSelect,onError});

  function draw() {
    const ready = kit.current;
    if (!ready) return;
    const {library,map,areas:layer,route,position} = ready;
    const inputs = latest.current;
    layer.clearLayers();
    for (const item of inputs.areas) {
      const active = inputs.selected === item.id;
      const polygon = library.polygon(item.shape.coordinates.map(ring => ring.map(([lon,lat]) => library.latLng(lat,lon))),{
        color:item.color, fillColor:item.color, fillOpacity:active ? .52 : .26, weight:active ? 4 : 2,
      }).addTo(layer);
      polygon.on('click',() => inputs.onSelect(item.id));
    }
    route.setLatLngs(inputs.track.map(point => [point.lat,point.lon]));
    const point = inputs.track.at(-1);
    if (point) {
      const where = library.latLng(point.lat,point.lon);
      position.setLatLng(where).addTo(map);
      if (!ready.centered || !map.getBounds().pad(-.18).contains(where)) {
        map.setView(where,Math.max(map.getZoom(),15));
        ready.centered = true;
      }
    } else {
      position.remove();
      ready.centered = false;
    }
  }

  useEffect(() => {
    latest.current = {areas,selected,track,locate,onBounds,onSelect,onError};
    draw();
  }, [areas,selected,track,locate,onBounds,onSelect,onError]);

  useEffect(() => {
    if (locate) kit.current?.map.setView([locate.lat,locate.lon],15);
  }, [locate]);

  useEffect(() => {
    let mounted = true, map: Leaflet.Map | undefined;
    let resize: ResizeObserver | undefined;
    void import('leaflet').then(library => {
      if (!mounted || !element.current) return;
      map = library.map(element.current,{
        minZoom:8, maxZoom:19, worldCopyJump:true, preferCanvas:true, scrollWheelZoom:false, zoomControl:false,
      }).setView([-12.066,-77.044],13);
      map.attributionControl.addAttribution(
        '<a href="https://openfreemap.org/">OpenFreeMap</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      );
      void import('@maplibre/maplibre-gl-leaflet').then(({maplibreGL}) => {
        if (!mounted || !map) return;
        const base = maplibreGL({
          style:'https://tiles.openfreemap.org/styles/positron',
          attributionControl:false,
        }).addTo(map).getMaplibreMap();
        base.on('error',()=>{if (mounted && !base.isStyleLoaded()) setTilesUnavailable(true);});
        base.on('load',()=>{if (mounted) setTilesUnavailable(false);});
        base.on('webglcontextlost',()=>{if (mounted) setTilesUnavailable(true);});
        base.on('webglcontextrestored',()=>{if (mounted) setTilesUnavailable(false);});
      }).catch(()=>{if (mounted) setTilesUnavailable(true);});
      kit.current = { library,map,areas:library.layerGroup().addTo(map),
        route:library.polyline([],{color:'#f74c22',weight:5,interactive:false}).addTo(map),
        position:library.circleMarker([0,0],{radius:6,color:'#fff',fillColor:'#fa541d',fillOpacity:1,weight:3,interactive:false}),
        centered:false,
      };
      const report = () => {
        if (!map) return;
        const view = map.getBounds();
        const center = map.getCenter().wrap();
        const half = Math.min(3.9,(view.getEast()-view.getWest())/2);
        latest.current.onBounds({west:Math.max(-180,center.lng-half),east:Math.min(180,center.lng+half),
          south:Math.max(-85,view.getSouth()),north:Math.min(85,view.getNorth())});
      };
      map.on('moveend',report);
      resize = new ResizeObserver(() => map?.invalidateSize({pan:false}));
      resize.observe(element.current);
      if (latest.current.locate) map.setView([latest.current.locate.lat,latest.current.locate.lon],15);
      draw(); report();
    }).catch(() => { if (mounted) latest.current.onError(); });
    return () => { mounted=false; resize?.disconnect();map?.remove();kit.current=null; };
  }, []);

  return <div className={styles.mapViewport}>
    <div ref={element} className={styles.map} role="region" aria-label="Mapa interactivo de territorios"/>
    <div className={styles.zoom} role="group" aria-label="Escala del mapa">
      <button type="button" aria-label="Acercar mapa" onClick={()=>kit.current?.map.zoomIn()}>+</button>
      <button type="button" aria-label="Alejar mapa" onClick={()=>kit.current?.map.zoomOut()}>−</button>
    </div>
    {tilesUnavailable && <p role="status" className={styles.tileNotice}>El mapa base no cargó. La ruta y los límites siguen visibles.</p>}
  </div>;
}
