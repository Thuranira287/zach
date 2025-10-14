import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { CreditCard, MapPin, Phone, User, ArrowLeft, CheckCircle } from 'lucide-react'
import { ordersAPI, paymentsAPI } from '../api'
import toast from 'react-hot-toast'

const Checkout = () => {
  const [cart, setCart] = useState([])
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [formData, setFormData] = useState({
    phone: '',
    address: '',
    city: '',
    notes: ''
  })
  const [paymentMethod, setPaymentMethod] = useState('mpesa')
  const navigate = useNavigate()

  useEffect(() => {
    loadCart()
    loadUser()
  }, [])

  const loadCart = () => {
    const savedCart = JSON.parse(localStorage.getItem('cart') || '[]')
    setCart(savedCart)
    
    if (savedCart.length === 0) {
      navigate('/cart')
    }
  }

  const loadUser = () => {
    const userData = localStorage.getItem('user')
    if (userData) {
      const user = JSON.parse(userData)
      setUser(user)
      setFormData(prev => ({
        ...prev,
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || ''
      }))
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0)
  }

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0)
  }

  const validateForm = () => {
    if (!formData.phone.trim()) {
      toast.error('Phone number is required')
      return false
    }
    if (!formData.address.trim()) {
      toast.error('Delivery address is required')
      return false
    }
    if (!formData.city.trim()) {
      toast.error('City is required')
      return false
    }
    return true
  }

  const handleMpesaPayment = async () => {
    if (!validateForm()) return

    setPaymentLoading(true)
    try {
      // Create order first
      const orderData = {
        items: cart.map(item => ({
          product_id: item.id,
          quantity: item.quantity,
          price: item.price
        })),
        delivery_address: `${formData.address}, ${formData.city}`,
        phone: formData.phone,
        notes: formData.notes,
        total_amount: getTotalPrice()
      }

      const orderResponse = await ordersAPI.create(orderData)
      const order = orderResponse.data

      // Initiate M-Pesa STK Push
      const paymentData = {
        phone: formData.phone.replace(/\D/g, ''), // Remove non-digits
        amount: getTotalPrice(),
        order_id: order.id,
        account_reference: `SAKU-${order.id}`,
        transaction_desc: `Saku Grocery Order #${order.id}`
      }

      const paymentResponse = await paymentsAPI.initiateSTKPush(paymentData)
      
      if (paymentResponse.data.success) {
        toast.success('Payment request sent to your phone. Please check your M-Pesa menu.')
        
        // Clear cart
        localStorage.removeItem('cart')
        setCart([])
        
        // Redirect to order status
        navigate(`/order/${order.id}`)
      } else {
        toast.error('Failed to initiate payment. Please try again.')
      }
    } catch (error) {
      console.error('Payment error:', error)
      toast.error('Payment failed. Please try again.')
    } finally {
      setPaymentLoading(false)
    }
  }

  const handlePlaceOrder = async () => {
    if (!validateForm()) return

    setLoading(true)
    try {
      const orderData = {
        items: cart.map(item => ({
          product_id: item.id,
          quantity: item.quantity,
          price: item.price
        })),
        delivery_address: `${formData.address}, ${formData.city}`,
        phone: formData.phone,
        notes: formData.notes,
        total_amount: getTotalPrice(),
        payment_method: paymentMethod
      }

      const response = await ordersAPI.create(orderData)
      
      // Clear cart
      localStorage.removeItem('cart')
      setCart([])
      
      toast.success('Order placed successfully!')
      navigate(`/order/${response.data.id}`)
    } catch (error) {
      console.error('Order error:', error)
      toast.error('Failed to place order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <h2 className="text-2xl font-semibold text-gray-600 mb-4">
          Your cart is empty
        </h2>
        <button
          onClick={() => navigate('/')}
          className="btn-primary"
        >
          Continue Shopping
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center space-x-4 mb-8">
        <button
          onClick={() => navigate('/cart')}
          className="flex items-center space-x-2 text-gray-600 hover:text-primary-600"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Back to Cart</span>
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Checkout Form */}
        <div className="space-y-6">
          {/* Delivery Information */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
              <MapPin className="h-5 w-5 mr-2" />
              Delivery Information
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+254 700 000 000"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Delivery Address *
                </label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Enter your full delivery address"
                  rows={3}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City *
                </label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="Nairobi"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Order Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Any special instructions for delivery"
                  rows={2}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
              <CreditCard className="h-5 w-5 mr-2" />
              Payment Method
            </h2>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="mpesa"
                  name="paymentMethod"
                  value="mpesa"
                  checked={paymentMethod === 'mpesa'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-4 w-4 text-primary-600"
                />
                <label htmlFor="mpesa" className="flex items-center space-x-2">
                  <img src="/mpesa-logo.png" alt="M-Pesa" className="h-6" />
                  <span className="font-medium">M-Pesa STK Push</span>
                </label>
              </div>
              
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="cash"
                  name="paymentMethod"
                  value="cash"
                  checked={paymentMethod === 'cash'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-4 w-4 text-primary-600"
                />
                <label htmlFor="cash" className="font-medium">
                  Cash on Delivery
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Summary</h2>
            
            {/* Order Items */}
            <div className="space-y-3 mb-6">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <CreditCard className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <p className="font-semibold text-gray-900">
                    KES {(item.price * item.quantity).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal ({getTotalItems()} items)</span>
                <span>KES {getTotalPrice().toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                <span>KES 0</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-gray-900">
                <span>Total</span>
                <span>KES {getTotalPrice().toLocaleString()}</span>
              </div>
            </div>

            {/* Place Order Button */}
            <button
              onClick={paymentMethod === 'mpesa' ? handleMpesaPayment : handlePlaceOrder}
              disabled={loading || paymentLoading}
              className="w-full btn-primary py-3 text-lg font-semibold mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading || paymentLoading ? (
                'Processing...'
              ) : paymentMethod === 'mpesa' ? (
                'Pay with M-Pesa'
              ) : (
                'Place Order'
              )}
            </button>

            {paymentMethod === 'mpesa' && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <div className="flex items-start space-x-2">
                  <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium">M-Pesa Payment Instructions:</p>
                    <ul className="mt-1 space-y-1 text-xs">
                      <li>• You will receive an M-Pesa prompt on your phone</li>
                      <li>• Enter your M-Pesa PIN to complete payment</li>
                      <li>• Your order will be confirmed automatically</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Checkout