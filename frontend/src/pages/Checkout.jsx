import React, {useState} from 'react';
import {loadStripe} from '@stripe/stripe-js';
import {Elements, CardElement, useStripe, useElements} from '@stripe/react-stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

function CheckoutForm(){
  const stripe = useStripe();
  const elements = useElements();
  const [email,setEmail] = useState('');
  const [status,setStatus] = useState('');

  async function handleSubmit(e){
    e.preventDefault();
    const cart = JSON.parse(localStorage.getItem('cart')||'[]');
    const amount = cart.reduce((s,i)=>s+i.price*i.qty,0);
    const token = localStorage.getItem('accessToken');
    if(!token){ setStatus('Please login before checkout'); return; }
    setStatus('Creating payment intent...');
    const res = await fetch('/api/create-payment-intent', {method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body: JSON.stringify({amount})});
    const data = await res.json();
    if(data.error){ setStatus('Server error: '+data.error); return; }
    setStatus('Confirming payment (demo) — in production call stripe.confirmCardPayment(...)');
    // Demo: skip real confirm, create order record
    const orderRes = await fetch('/api/orders', {method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}, body: JSON.stringify({items:cart,total:amount,shipping:email,paymentIntentId: data.id||''})});
    const orderJson = await orderRes.json();
    if(orderJson.error){ setStatus('Order error: '+orderJson.error); return; }
    localStorage.removeItem('cart');
    setStatus('Order created! ID: '+orderJson.orderId);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow max-w-lg">
      <div className="mb-2"><input className="border p-2 w-full" placeholder="Email for receipt" value={email} onChange={e=>setEmail(e.target.value)}/></div>
      <div className="mb-4 border p-2"><CardElement /></div>
      <button className="bg-blue-600 text-white px-4 py-2 rounded" type="submit">Pay</button>
      <div className="mt-2 text-sm">{status}</div>
    </form>
  );
}

export default function Checkout(){
  return (
    <Elements stripe={stripePromise}>
      <div>
        <h2 className="text-xl font-bold mb-4">Checkout</h2>
        <CheckoutForm />
      </div>
    </Elements>
  );
}
