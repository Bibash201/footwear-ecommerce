import React, {useState} from 'react';
import { useNavigate } from 'react-router-dom';
const API = import.meta.env.VITE_API_URL || '';

export default function Login(){
  const [email,setEmail] = useState(''); const [password,setPassword] = useState(''); const [msg,setMsg] = useState('');
  const nav = useNavigate();
  async function doLogin(e){
    e.preventDefault();
    const res = await fetch(API + '/api/auth/login', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email,password})});
    const data = await res.json();
    if(data.error) { setMsg(data.error); return; }
    localStorage.setItem('accessToken', data.access);
    localStorage.setItem('refreshToken', data.refresh);
    if(data.is_admin) localStorage.setItem('isAdmin','1');
    setMsg('Logged in');
    nav('/');
  }
  return (
    <div className="max-w-md">
      <h2 className="text-xl font-bold mb-4">Login</h2>
      <form onSubmit={doLogin} className="bg-white p-4 rounded shadow">
        <div className="mb-2"><input className="border p-2 w-full" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/></div>
        <div className="mb-2"><input type="password" className="border p-2 w-full" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)}/></div>
        <button className="bg-blue-600 text-white px-4 py-2 rounded" type="submit">Login</button>
        <div className="mt-2 text-sm text-red-600">{msg}</div>
      </form>
    </div>
  );
}
