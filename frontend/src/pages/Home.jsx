import React, {useEffect, useState} from 'react';
import { Link } from 'react-router-dom';
const API = import.meta.env.VITE_API_URL || '';

export default function Home(){
  const [products,setProducts] = useState([]);
  useEffect(()=>{ fetch(API + '/api/products?limit=12').then(r=>r.json()).then(d=>setProducts(d.items||[])); },[]);
  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {products.map(p=>(
          <div key={p.id} className="bg-white p-4 rounded shadow">
            <Link to={'/product/'+p.id}><img src={p.image||'/placeholder.png'} className="w-full h-40 object-cover rounded" alt={p.title} /></Link>
            <h3 className="mt-2 font-semibold">{p.title}</h3>
            <div className="flex justify-between items-center mt-2">
              <div className="font-bold">${Number(p.price).toFixed(2)}</div>
              <button onClick={async ()=>{ const cart = JSON.parse(localStorage.getItem('cart')||'[]'); const found = cart.find(i=>i.id===p.id); if(found) found.qty+=1; else cart.push({...p,qty:1}); localStorage.setItem('cart', JSON.stringify(cart)); alert('Added to cart'); }} className="bg-blue-600 text-white px-3 py-1 rounded">Add</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
