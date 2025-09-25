import React, { useRef, useEffect } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './components/mapStyles.css';

const MunicipalitiesMap = ({ target, onClickMunicipality, data, acertos }) => {
  const mapRef = useRef();

  const highlightFeature = (e) => {
    e.target.setStyle({
      weight: 3,
      color: '#1E90FF',
      fillOpacity: 0.5,
    });
    e.target.bringToFront();
  };

  const resetHighlight = (e) => {
    e.target.setStyle({
      weight: 1,
      color: 'gray',
      fillOpacity: 0.2,
    });
  };

  const onEachFeature = (feature, layer) => {
    layer.on({
      click: () => onClickMunicipality(feature.properties.NM_MUN),
      mouseover: highlightFeature,
      mouseout: resetHighlight,
    });

    // Só mostra o nome se for o município pedido
    if (feature.properties.NM_MUN === target) {
      layer.bindTooltip(feature.properties.NM_MUN, {
        direction: "top",
        className: "municipio-tooltip"
      });
    }
  };

  useEffect(() => {
    if (!mapRef.current || !target) return;
    const map = mapRef.current;
    let layerToZoom = null;
    map.eachLayer(layer => {
      if (layer.feature?.properties.NM_MUN === target) {
        layerToZoom = layer;
      }
    });
    if (layerToZoom) map.fitBounds(layerToZoom.getBounds(), { padding: [50, 50] });
  }, [target]);

  return (
    <MapContainer
      style={{ height: '70vh', width: '100%' }}
      center={[-19.0, -40.5]}
      zoom={7}
      ref={mapRef}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <GeoJSON data={data} onEachFeature={onEachFeature} />
    </MapContainer>
  );
};

export default MunicipalitiesMap;
