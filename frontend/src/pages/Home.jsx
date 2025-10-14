import React, { useEffect, useState } from 'react'
import { api } from '../api'
import ProductCard from '../components/ProductCard.jsx'

export default function Home() {
  const [products, setProducts] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 12

  useEffect(() => {
    api.get('/products', { params: { page, limit } }).then(({ data }) => {
      setProducts(data.items)
      setTotal(data.total)
    })
  }, [page])

  const addToCart = (product) => {
    const raw = localStorage.getItem('cart')
    const cart = raw ? JSON.parse(raw) : []
    const existing = cart.find(i => i.id === product.id)
    if (existing) existing.quantity += 1
    else cart.push({ id: product.id, name: product.name, price: product.price, quantity: 1 })
    localStorage.setItem('cart', JSON.stringify(cart))
    alert('Added to cart')
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Products</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {products.map(p => (
          <ProductCard key={p.id} product={p} onAdd={addToCart} />
        ))}
      </div>
      <div className="mt-4 flex justify-center items-center space-x-2">
        <button disabled={page===1} onClick={() => setPage(p => p-1)} className="px-3 py-1 border rounded">Prev</button>
        <span>Page {page} / {totalPages||1}</span>
        <button disabled={page===totalPages} onClick={() => setPage(p => p+1)} className="px-3 py-1 border rounded">Next</button>
      </div>
    </div>
  )
}
