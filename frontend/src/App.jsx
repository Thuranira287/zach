import React, { useEffect, useState } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Product from './pages/Product.jsx'
import Cart from './pages/Cart.jsx'
import Checkout from './pages/Checkout.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import MyOrders from './pages/MyOrders.jsx'
import OrderStatus from './pages/OrderStatus.jsx'

function NavBar({ user, onLogout }) {
  return (
    <nav className="bg-white shadow">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link className="font-bold text-xl" to="/">Saku Grocery</Link>
        <div className="space-x-4">
          <Link to="/">Home</Link>
          <Link to="/cart">Cart</Link>
          {user && <Link to="/my-orders">My Orders</Link>}
          {user?.role !== 'customer' && user && (<Link to="/admin">Admin</Link>)}
          {!user ? (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          ) : (
            <button onClick={onLogout} className="text-red-600">Logout</button>
          )}
        </div>
      </div>
    </nav>
  )
}

export default function App() {
  const [user, setUser] = useState(() => {
    const json = localStorage.getItem('user')
    return json ? JSON.parse(json) : null
  })

  useEffect(() => {
    if (user) localStorage.setItem('user', JSON.stringify(user))
    else localStorage.removeItem('user')
  }, [user])

  const navigate = useNavigate()
  const logout = () => { setUser(null); navigate('/') }

  return (
    <div>
      <NavBar user={user} onLogout={logout} />
      <div className="max-w-6xl mx-auto p-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout user={user} setUser={setUser} />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route path="/admin" element={<AdminDashboard user={user} />} />
          <Route path="/my-orders" element={<MyOrders user={user} />} />
          <Route path="/order/:id" element={<OrderStatus user={user} />} />
        </Routes>
      </div>
    </div>
  )
}
