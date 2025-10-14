import React, { useState } from 'react'
import { api, setAuthToken } from '../api'
import { useNavigate } from 'react-router-dom'

export default function Register({ setUser }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.post('/auth/register', { name, email, password })
      setUser({ ...data.user, token: data.token })
      setAuthToken(data.token)
      navigate('/')
    } catch (e) {
      alert(e.response?.data?.error || 'Register failed')
    }
  }

  return (
    <form onSubmit={submit} className="max-w-md mx-auto space-y-3">
      <h1 className="text-2xl font-bold mb-2">Register</h1>
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" className="border p-2 rounded w-full" />
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="border p-2 rounded w-full" />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="border p-2 rounded w-full" />
      <button className="px-4 py-2 bg-green-600 text-white rounded">Create account</button>
    </form>
  )
}
