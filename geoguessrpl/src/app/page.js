"use client";

import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { useMap, useMapEvents } from 'react-leaflet/hooks'
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
export default function Home() {
  const  [position, setPosition] = useState([52.2297, 21.0122]); 
    function MapClick({onClick}){
    useMapEvents({
      click(e){
        onClick([e.latlng.lat, e.latlng.lng])
      }
    })

  }
const point1 = L.latLng(52.2297, 21.0122);
const point2 = L.latLng(18.9750, 72.8258);
const dystans = point1.distanceTo(point2);
  return (
  <div className="w-full min-h-screen"> 
  <MapContainer className="w-full min-h-screen" center={position} zoom={7} scrollWheelZoom={false}>
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
    <Marker position={position}>
      <Popup>
        Pinezka. <br /> W Warszawie.
      </Popup>
    </Marker>
    <MapClick onClick={setPosition} />
  </MapContainer>
  <p>Siema to odległość: {dystans.toFixed(2)} m</p>
  </div>
  
  );
}
