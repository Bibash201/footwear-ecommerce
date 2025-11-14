import React, {useEffect, useState} from 'react';
import { useParams } from 'react-router-dom';
const API = import.meta.env.VITE_API_URL || '';

export default function Product(){
  const {id} = useParams();
  const [p,setP] = useState(null);
  useEffect(()=>{ fetch(API + '/api/products/'+id).then(r=>r.json()).then(setP); },[id]);
  if(!p) return <div>Loading...</div>;
  return (
    <div className="flex gap-6">
      <div className="flex-1">
        <img src={p.image||'/placeholder.png'} className="w-full h-96 object-cover rounded" alt={p.title} />
        <h2 className="text-2xl font-bold mt-4">{p.title}</h2>
        <p className="mt-2">{p.description}</p>
        <div className="mt-4 flex items-center gap-4">
          <div className="text-xl font-bold">${Number(p.price).toFixed(2)}</div>
          <button onClick={()=>{ const cart = JSON.parse(localStorage.getItem('cart')||'[]'); const found = cart.find(i=>i.id===p.id); if(found) found.qty+=1; else cart.push({...p,qty:1}); localStorage.setItem('cart', JSON.stringify(cart)); alert('Added to cart'); }} className="bg-blue-600 text-white px-3 py-1 rounded">Add</button>
        </div>
      </div>
      <aside className="w-80">
        <div className="bg-white p-4 rounded shadow">
          <div>Stock: {p.stock}</div>
          <div>Category: {p.category}</div>
        </div>
      </aside>
    </div>
  );
}
