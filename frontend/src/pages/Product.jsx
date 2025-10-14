import React, { useEffect, useState } from 'react'
import { api } from '../api'
import { useParams } from 'react-router-dom'

export default function Product() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)

  useEffect(() => {
    api.get(`/products/${id}`).then(({ data }) => setProduct(data))
  }, [id])

  if (!product) return <div>Loading...</div>

  const addToCart = () => {
    const raw = localStorage.getItem('cart')
    const cart = raw ? JSON.parse(raw) : []
    const existing = cart.find(i => i.id === product.id)
    if (existing) existing.quantity += 1
    else cart.push({ id: product.id, name: product.name, price: product.price, quantity: 1 })
    localStorage.setItem('cart', JSON.stringify(cart))
    alert('Added to cart')
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <img src={product.image_url || 'https://via.placeholder.com/600x400?text=Product'} alt={product.name} className="w-full h-80 object-cover rounded" />
      <div>
        <h1 className="text-2xl font-bold">{product.name}</h1>
        <p className="mt-2">{product.description}</p>
        <div className="mt-4 text-xl font-semibold">${Number(product.price).toFixed(2)}</div>
        <button onClick={addToCart} className="mt-4 px-4 py-2 bg-green-600 text-white rounded">Add to Cart</button>
      </div>
    </div>
  )
}
