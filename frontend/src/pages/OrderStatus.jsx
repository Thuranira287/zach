import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { getOrder } from '../api';

function OrderStatus({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    fetchOrder();

    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchOrder, 10000);
    return () => clearInterval(interval);
  }, [user, id]);

  const fetchOrder = async () => {
    try {
      const response = await getOrder(id);
      setOrder(response.data);
      setError('');
    } catch (err) {
      setError('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge badge-warning',
      paid: 'badge badge-info',
      processing: 'badge badge-info',
      shipped: 'badge badge-info',
      delivered: 'badge badge-success',
      cancelled: 'badge badge-danger'
    };
    return badges[status] || 'badge';
  };

  const getStatusSteps = (currentStatus) => {
    const steps = ['pending', 'paid', 'processing', 'shipped', 'delivered'];
    const currentIndex = steps.indexOf(currentStatus);
    
    if (currentStatus === 'cancelled') {
      return [{ name: 'Cancelled', active: true, completed: true }];
    }

    return steps.map((step, index) => ({
      name: step.charAt(0).toUpperCase() + step.slice(1),
      active: index === currentIndex,
      completed: index < currentIndex
    }));
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <p className="mt-4 text-gray-600">Loading order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="text-center py-12">
        <p className="text-xl text-red-600">{error || 'Order not found'}</p>
        <button onClick={() => navigate('/my-orders')} className="btn btn-primary mt-4">
          Back to My Orders
        </button>
      </div>
    );
  }

  const paymentStatus = searchParams.get('payment');

  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={() => navigate('/my-orders')}
        className="mb-6 text-primary-600 hover:text-primary-700 flex items-center"
      >
        <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to My Orders
      </button>

      {/* Payment Status Alert */}
      {paymentStatus === 'initiated' && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded mb-6">
          <p className="font-medium">M-Pesa payment initiated!</p>
          <p className="text-sm">Check your phone for the M-Pesa prompt. This page will auto-refresh to show payment status.</p>
        </div>
      )}

      {paymentStatus === 'failed' && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-6">
          <p className="font-medium">Payment initiation encountered an issue</p>
          <p className="text-sm">Your order has been created but payment needs to be completed. Please contact support.</p>
        </div>
      )}

      <div className="card mb-6">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Order #{order.id}</h1>
            <p className="text-gray-600">
              Placed on {new Date(order.created_at).toLocaleString()}
            </p>
            <p className="text-sm text-gray-500 mt-2">Auto-refreshing every 10s</p>
          </div>
          <span className={getStatusBadge(order.status)}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </span>
        </div>

        {/* Order Progress */}
        {order.status !== 'cancelled' && (
          <div className="mb-8">
            <h3 className="font-semibold mb-4">Order Progress</h3>
            <div className="flex justify-between">
              {getStatusSteps(order.status).map((step, index) => (
                <div key={index} className="flex flex-col items-center flex-1">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      step.completed || step.active
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-300 text-gray-600'
                    }`}
                  >
                    {step.completed ? '✓' : index + 1}
                  </div>
                  <p className="text-xs mt-2 text-center">{step.name}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Delivery Information */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="font-semibold mb-2">Delivery Address</h3>
            <p className="text-gray-700">{order.delivery_address}</p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Contact Phone</h3>
            <p className="text-gray-700">{order.phone}</p>
          </div>
        </div>

        {/* Order Items */}
        <div>
          <h3 className="font-semibold mb-4">Order Items</h3>
          <div className="space-y-3">
            {order.items && order.items.map((item, index) => (
              <div key={index} className="flex items-center justify-between py-3 border-b">
                <div className="flex items-center space-x-4">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.product_name}
                      className="w-16 h-16 object-cover rounded"
                    />
                  )}
                  <div>
                    <p className="font-medium">{item.product_name}</p>
                    <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                  </div>
                </div>
                <p className="font-medium">
                  KSh {(parseFloat(item.price) * item.quantity).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Order Total */}
        <div className="mt-6 pt-6 border-t">
          <div className="flex justify-between text-2xl font-bold">
            <span>Total</span>
            <span className="text-primary-600">
              KSh {parseFloat(order.total_amount).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderStatus;
