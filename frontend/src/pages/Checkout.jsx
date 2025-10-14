import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrder, initiateSTKPush } from '../api';

function Checkout({ cart, user, clearCart }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    delivery_address: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user) {
      navigate('/login');
      return;
    }

    if (cart.length === 0) {
      setError('Your cart is empty');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Create order
      const orderData = {
        items: cart.map(item => ({
          product_id: item.id,
          quantity: item.quantity
        })),
        delivery_address: formData.delivery_address,
        phone: formData.phone
      };

      const orderResponse = await createOrder(orderData);
      const orderId = orderResponse.data.order.id;

      // Format phone number for M-Pesa (254XXXXXXXXX)
      let mpesaPhone = formData.phone.replace(/\s+/g, '');
      if (mpesaPhone.startsWith('0')) {
        mpesaPhone = '254' + mpesaPhone.substring(1);
      } else if (!mpesaPhone.startsWith('254')) {
        mpesaPhone = '254' + mpesaPhone;
      }

      // Initiate M-Pesa payment
      try {
        await initiateSTKPush({
          order_id: orderId,
          phone: mpesaPhone
        });

        // Clear cart and redirect
        clearCart();
        navigate(`/order/${orderId}?payment=initiated`);
      } catch (paymentError) {
        // Order created but payment failed - still navigate to order page
        console.error('Payment initiation failed:', paymentError);
        clearCart();
        navigate(`/order/${orderId}?payment=failed`);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to create order. Please try again.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <h2 className="text-2xl font-semibold mb-4">Please login to checkout</h2>
        <button onClick={() => navigate('/login')} className="btn btn-primary">
          Login
        </button>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <h2 className="text-2xl font-semibold mb-4">Your cart is empty</h2>
        <button onClick={() => navigate('/')} className="btn btn-primary">
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Checkout Form */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Delivery Information</h2>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={user.name}
                disabled
                className="input bg-gray-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number (for M-Pesa)
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
                placeholder="0712345678"
                className="input"
              />
              <p className="text-xs text-gray-500 mt-1">
                Enter the M-Pesa phone number to receive payment prompt
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Delivery Address
              </label>
              <textarea
                name="delivery_address"
                value={formData.delivery_address}
                onChange={handleChange}
                required
                rows={4}
                placeholder="Enter your full delivery address"
                className="input"
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded p-4">
              <h3 className="font-medium text-blue-900 mb-2">Payment via M-Pesa</h3>
              <p className="text-sm text-blue-800">
                You will receive an M-Pesa STK push prompt on your phone. 
                Enter your PIN to complete the payment.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn btn-primary py-3"
            >
              {loading ? 'Processing...' : `Pay KSh ${total.toFixed(2)} via M-Pesa`}
            </button>
          </form>
        </div>

        {/* Order Summary */}
        <div>
          <div className="card sticky top-4">
            <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

            <div className="space-y-3 mb-6 max-h-64 overflow-y-auto">
              {cart.map(item => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-gray-700">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-medium">
                    KSh {(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <hr className="my-4" />

            <div className="space-y-2">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>KSh {total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery</span>
                <span className="text-green-600">FREE</span>
              </div>
              <hr className="my-2" />
              <div className="flex justify-between text-xl font-bold">
                <span>Total</span>
                <span className="text-primary-600">KSh {total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
