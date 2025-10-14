import React from 'react'
import { Link } from 'react-router-dom'

export default function ProductCard({ product, onAdd }) {
  return (
    <div className="bg-white shadow rounded p-4 flex flex-col">
      <img src={product.image_url || 'https://via.placeholder.com/300x200?text=Product'} alt={product.name} className="w-full h-40 object-cover rounded" />
      <h3 className="mt-2 font-semibold">{product.name}</h3>
      <p className="text-sm text-gray-600 line-clamp-2">{product.description}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="font-bold">${Number(product.price).toFixed(2)}</span>
        <button onClick={() => onAdd(product)} className="px-3 py-1 bg-green-600 text-white rounded">Add</button>
      </div>
      <Link to={`/product/${product.id}`} className="text-blue-600 mt-2">View</Link>
    </div>
  )
}
