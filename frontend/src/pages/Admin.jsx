import React, {useEffect, useState} from 'react';
const API = import.meta.env.VITE_API_URL || '';

export default function Admin(){
  const [products,setProducts] = useState([]);
  const [form,setForm] = useState({title:'',description:'',price:0,stock:0,category:'',slug:''});
  const [file,setFile] = useState(null);
  const token = localStorage.getItem('accessToken');

  useEffect(()=> fetchProducts(), []);

  async function fetchProducts(){
    const res = await fetch(API + '/api/products?limit=100');
    const data = await res.json();
    setProducts(data.items||[]);
  }

  async function create(e){
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k,v])=> fd.append(k,v));
    if(file) fd.append('image', file);
    const res = await fetch(API + '/api/admin/products', {method:'POST', headers:{'Authorization':'Bearer '+token}, body: fd});
    const data = await res.json();
    if(data.error) return alert(data.error);
    fetchProducts();
    alert('Created');
  }

  async function remove(id){
    if(!confirm('Delete?')) return;
    const res = await fetch(API + '/api/admin/products/'+id, {method:'DELETE', headers:{'Authorization':'Bearer '+token}});
    const data = await res.json(); if(data.error) return alert(data.error);
    fetchProducts();
  }

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Admin</h2>
      <form onSubmit={create} className="bg-white p-4 rounded shadow mb-4">
        <input className="border p-2 w-full mb-2" placeholder="Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
        <textarea className="border p-2 w-full mb-2" placeholder="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
        <div className="flex gap-2 mb-2">
          <input className="border p-2" placeholder="Price" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/>
          <input className="border p-2" placeholder="Stock" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/>
          <input className="border p-2" placeholder="Category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/>
        </div>
        <input type="file" onChange={e=>setFile(e.target.files[0])} className="mb-2"/>
        <button className="bg-green-600 text-white px-4 py-2 rounded" type="submit">Create</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map(p=>(
          <div key={p.id} className="bg-white p-4 rounded shadow">
            <img src={p.image||'/placeholder.png'} className="w-full h-40 object-cover rounded"/>
            <h3 className="mt-2 font-semibold">{p.title}</h3>
            <div className="flex justify-between mt-2"><div>${p.price}</div><div><button onClick={()=>remove(p.id)} className="px-3 py-1 bg-red-500 text-white rounded">Delete</button></div></div>
          </div>
        ))}
      </div>
    </div>
  );
}
