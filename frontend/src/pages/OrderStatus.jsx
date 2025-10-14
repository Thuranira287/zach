import React, { useEffect, useState } from 'react'
import { api } from '../api'
import { useParams } from 'react-router-dom'

export default function OrderStatus({ user }) {
  const { id } = useParams()
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!user?.token) return
    api.defaults.headers.common['Authorization'] = `Bearer ${user.token}`

    const fetchOrder = () => api.get(`/orders/${id}`).then(({ data }) => setData(data))
    fetchOrder()
    const t = setInterval(fetchOrder, 10000)
    return () => clearInterval(t)
  }, [user, id])

  if (!user) return <div>Please login</div>
  if (!data) return <div>Loading...</div>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Order #{id}</h1>
      <div>Status: {data.order.status}</div>
      <div>Total: ${Number(data.order.total_amount).toFixed(2)}</div>
      {data.order.mpesa_receipt_number && (
        <div>Mpesa Receipt: {data.order.mpesa_receipt_number}</div>
      )}
      <h2 className="font-semibold mt-4">Items</h2>
      <ul className="list-disc ml-5">
        {data.items.map(i => (
          <li key={i.id}>Product {i.product_id} x {i.quantity} @ ${Number(i.unit_price).toFixed(2)}</li>
        ))}
      </ul>
    </div>
  )
}
