import React, { useState } from 'react'
import { api, setAuthToken } from '../api'
import { useNavigate } from 'react-router-dom'

export default function Login({ setUser }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.post('/auth/login', { email, password })
      setUser({ ...data.user, token: data.token })
      setAuthToken(data.token)
      navigate('/')
    } catch (e) {
      alert(e.response?.data?.error || 'Login failed')
    }
  }

  return (
    <form onSubmit={submit} className="max-w-md mx-auto space-y-3">
      <h1 className="text-2xl font-bold mb-2">Login</h1>
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="border p-2 rounded w-full" />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="border p-2 rounded w-full" />
      <button className="px-4 py-2 bg-blue-600 text-white rounded">Login</button>
    </form>
  )
}
