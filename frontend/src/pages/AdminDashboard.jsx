import React, { useEffect, useState } from 'react'
import { api, uploadToS3 } from '../api'

export default function AdminDashboard({ user }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)

  const [sales, setSales] = useState([])
  const [lowStock, setLowStock] = useState([])

  useEffect(() => {
    if (!user?.token) return
    api.defaults.headers.common['Authorization'] = `Bearer ${user.token}`
    api.get('/admin/sales-summary').then(({ data }) => setSales(data.daily))
    api.get('/admin/low-stock').then(({ data }) => setLowStock(data))
  }, [user])

  const createProduct = async (e) => {
    e.preventDefault()
    try {
      let image_url
      if (file) image_url = await uploadToS3(file)
      const { data } = await api.post('/products', { name, price: Number(price), stock: Number(stock), description, image_url })
      alert(`Created product ${data.name}`)
      setName(''); setPrice(''); setStock(''); setDescription(''); setFile(null)
    } catch (e) {
      alert(e.response?.data?.error || 'Create failed')
    }
  }

  if (!user) return <div>Login as admin/staff to access</div>

  return (
    <div className="space-y-6">
      <form onSubmit={createProduct} className="space-y-2 max-w-lg">
        <h2 className="font-semibold text-lg">Create Product</h2>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" className="border p-2 rounded w-full" />
        <input value={price} onChange={e => setPrice(e.target.value)} placeholder="Price" className="border p-2 rounded w-full" />
        <input value={stock} onChange={e => setStock(e.target.value)} placeholder="Stock" className="border p-2 rounded w-full" />
        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Description" className="border p-2 rounded w-full" />
        <input type="file" onChange={e => setFile(e.target.files?.[0])} />
        <button className="px-4 py-2 bg-green-600 text-white rounded">Create</button>
      </form>

      <div>
        <h2 className="font-semibold text-lg mb-2">Sales (last days)</h2>
        <ul className="list-disc ml-5">
          {sales.map(s => <li key={s.d}>{s.d}: ${Number(s.total).toFixed(2)}</li>)}
        </ul>
      </div>

      <div>
        <h2 className="font-semibold text-lg mb-2">Low Stock</h2>
        <ul className="list-disc ml-5">
          {lowStock.map(p => <li key={p.id}>{p.name} - {p.stock}</li>)}
        </ul>
      </div>
    </div>
  )
}
