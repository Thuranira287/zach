import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export default function Cart() {
  const [items, setItems] = useState([])

  useEffect(() => {
    const raw = localStorage.getItem('cart')
    setItems(raw ? JSON.parse(raw) : [])
  }, [])

  const remove = (id) => {
    const next = items.filter(i => i.id !== id)
    setItems(next)
    localStorage.setItem('cart', JSON.stringify(next))
  }

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Cart</h1>
      {items.length === 0 ? (
        <p>Cart is empty</p>
      ) : (
        <>
          <ul className="space-y-2">
            {items.map(i => (
              <li key={i.id} className="flex items-center justify-between border p-2 rounded">
                <div>
                  <div className="font-semibold">{i.name}</div>
                  <div className="text-sm">Qty: {i.quantity}</div>
                </div>
                <div className="flex items-center space-x-4">
                  <div>${(i.price * i.quantity).toFixed(2)}</div>
                  <button onClick={() => remove(i.id)} className="text-red-600">Remove</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between">
            <div className="font-bold text-xl">Total: ${total.toFixed(2)}</div>
            <Link to="/checkout" className="px-4 py-2 bg-blue-600 text-white rounded">Checkout</Link>
          </div>
        </>
      )}
    </div>
  )
}
