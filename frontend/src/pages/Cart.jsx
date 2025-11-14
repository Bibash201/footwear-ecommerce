import React, {useEffect, useState} from 'react';
import { Link } from 'react-router-dom';

export default function Cart(){
  const [cart,setCart] = useState([]);
  useEffect(()=> setCart(JSON.parse(localStorage.getItem('cart')||'[]')), []);
  function changeQty(id,delta){ const c = cart.map(i=> i.id===id? {...i, qty: Math.max(1,i.qty+delta)}:i); setCart(c); localStorage.setItem('cart', JSON.stringify(c)); }
  function removeId(id){ const c = cart.filter(i=> i.id!==id); setCart(c); localStorage.setItem('cart', JSON.stringify(c)); }
  const total = cart.reduce((s,i)=> s + i.price * i.qty, 0);
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Your Cart</h2>
      {cart.length===0? <div className="text-gray-600">Cart is empty</div> : (
        <div>
          {cart.map(i=> <div key={i.id} className="bg-white p-4 rounded shadow mb-2 flex justify-between items-center"><div><strong>{i.title}</strong><div className="text-sm text-gray-600">${i.price}</div></div><div className="flex items-center gap-2"><button onClick={()=>changeQty(i.id,-1)} className="px-2 bg-gray-200 rounded">-</button><div>{i.qty}</div><button onClick={()=>changeQty(i.id,1)} className="px-2 bg-gray-200 rounded">+</button><button onClick={()=>removeId(i.id)} className="ml-2 text-red-600">Remove</button></div></div>)}
          <div className="mt-4"><strong>Total: ${total.toFixed(2)}</strong></div>
          <Link to="/checkout" className="bg-green-600 text-white px-4 py-2 rounded inline-block mt-3">Proceed to Checkout</Link>
        </div>
      )}
    </div>
  );
}
