import React, { useEffect, useState } from 'react'
import { api } from '../api'
import { Link } from 'react-router-dom'

export default function MyOrders({ user }) {
  const [orders, setOrders] = useState([])

  useEffect(() => {
    if (!user?.token) return
    api.defaults.headers.common['Authorization'] = `Bearer ${user.token}`

    const fetchOrders = () => api.get('/orders').then(({ data }) => setOrders(data))
    fetchOrders()
    const t = setInterval(fetchOrders, 10000)
    return () => clearInterval(t)
  }, [user])

  if (!user) return <div>Please login</div>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">My Orders</h1>
      <ul className="space-y-2">
        {orders.map(o => (
          <li key={o.id} className="border rounded p-2 flex items-center justify-between">
            <div>
              <div>ID: {o.id}</div>
              <div>Status: {o.status}</div>
              <div>Total: ${Number(o.total_amount).toFixed(2)}</div>
            </div>
            <Link to={`/order/${o.id}`} className="text-blue-600">View</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
