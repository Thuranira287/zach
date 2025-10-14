import React, { useEffect, useState } from 'react'
import { api, setAuthToken } from '../api'
import { useNavigate } from 'react-router-dom'

export default function Checkout({ user, setUser }) {
  const [items, setItems] = useState([])
  const [phone, setPhone] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const raw = localStorage.getItem('cart')
    setItems(raw ? JSON.parse(raw) : [])
  }, [])

  useEffect(() => {
    if (user?.token) setAuthToken(user.token)
  }, [user])

  const placeOrder = async () => {
    if (!user) {
      alert('Please login first')
      return
    }
    const total_amount = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
    try {
      const { data } = await api.post('/orders', {
        items: items.map(i => ({ product_id: i.id, quantity: i.quantity })),
        total_amount
      })
      const orderId = data.order.id
      await api.post('/payments/mpesa/stkpush', { order_id: orderId, phone })
      localStorage.removeItem('cart')
      navigate(`/order/${orderId}`)
    } catch (e) {
      alert(e.response?.data?.error || 'Failed to place order')
    }
  }

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Checkout</h1>
      <div className="space-y-2">
        <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="M-Pesa Phone" className="border p-2 rounded w-full" />
      </div>
      <div className="mt-4 font-bold">Total: ${total.toFixed(2)}</div>
      <button onClick={placeOrder} className="mt-4 px-4 py-2 bg-green-600 text-white rounded">Pay with M-Pesa</button>
    </div>
  )
}
