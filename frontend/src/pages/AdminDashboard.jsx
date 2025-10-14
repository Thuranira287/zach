import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getDashboardStats,
  getSalesSummary,
  getLowStock,
  createProduct,
  uploadImage
} from '../api';

function AdminDashboard({ user }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [sales, setSales] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProductForm, setShowProductForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: '',
    image_url: ''
  });

  useEffect(() => {
    if (!user || (user.role !== 'admin' && user.role !== 'staff')) {
      navigate('/');
      return;
    }

    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, salesRes, stockRes] = await Promise.all([
        getDashboardStats(),
        getSalesSummary({ period: 'daily' }),
        getLowStock(10)
      ]);

      setStats(statsRes.data);
      setSales(salesRes.data);
      setLowStock(stockRes.data.products);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleProductFormChange = (e) => {
    setProductForm({
      ...productForm,
      [e.target.name]: e.target.value
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const response = await uploadImage(file);
      setProductForm({
        ...productForm,
        image_url: response.data.url
      });
    } catch (err) {
      alert('Failed to upload image: ' + (err.response?.data?.error || 'Unknown error'));
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    
    try {
      await createProduct({
        ...productForm,
        price: parseFloat(productForm.price),
        stock: parseInt(productForm.stock)
      });

      alert('Product created successfully!');
      setShowProductForm(false);
      setProductForm({
        name: '',
        description: '',
        price: '',
        stock: '',
        category: '',
        image_url: ''
      });
      fetchDashboardData();
    } catch (err) {
      alert('Failed to create product: ' + (err.response?.data?.error || 'Unknown error'));
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        <p className="mt-4 text-gray-600">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <button
          onClick={() => setShowProductForm(!showProductForm)}
          className="btn btn-primary"
        >
          {showProductForm ? 'Cancel' : '+ Add Product'}
        </button>
      </div>

      {/* Product Creation Form */}
      {showProductForm && (
        <div className="card mb-8">
          <h2 className="text-xl font-semibold mb-4">Create New Product</h2>
          <form onSubmit={handleCreateProduct} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={productForm.name}
                  onChange={handleProductFormChange}
                  required
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  name="category"
                  value={productForm.category}
                  onChange={handleProductFormChange}
                  className="input"
                  placeholder="e.g., Dairy, Grains"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price (KSh) *
                </label>
                <input
                  type="number"
                  name="price"
                  value={productForm.price}
                  onChange={handleProductFormChange}
                  required
                  min="0"
                  step="0.01"
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stock *
                </label>
                <input
                  type="number"
                  name="stock"
                  value={productForm.stock}
                  onChange={handleProductFormChange}
                  required
                  min="0"
                  className="input"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={productForm.description}
                onChange={handleProductFormChange}
                rows={3}
                className="input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                className="input"
              />
              {uploading && <p className="text-sm text-gray-600 mt-1">Uploading...</p>}
              {productForm.image_url && (
                <img
                  src={productForm.image_url}
                  alt="Preview"
                  className="mt-2 w-32 h-32 object-cover rounded"
                />
              )}
            </div>

            <button type="submit" className="btn btn-primary">
              Create Product
            </button>
          </form>
        </div>
      )}

      {/* Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card bg-blue-50">
          <h3 className="text-sm font-medium text-blue-900 mb-2">Total Customers</h3>
          <p className="text-3xl font-bold text-blue-600">{stats?.totalCustomers || 0}</p>
        </div>

        <div className="card bg-green-50">
          <h3 className="text-sm font-medium text-green-900 mb-2">Total Products</h3>
          <p className="text-3xl font-bold text-green-600">{stats?.totalProducts || 0}</p>
        </div>

        <div className="card bg-yellow-50">
          <h3 className="text-sm font-medium text-yellow-900 mb-2">Pending Orders</h3>
          <p className="text-3xl font-bold text-yellow-600">{stats?.pendingOrders || 0}</p>
        </div>

        <div className="card bg-purple-50">
          <h3 className="text-sm font-medium text-purple-900 mb-2">Today's Revenue</h3>
          <p className="text-3xl font-bold text-purple-600">
            KSh {parseFloat(stats?.todayRevenue || 0).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Sales Summary */}
      {sales && (
        <div className="card mb-8">
          <h2 className="text-xl font-semibold mb-4">Daily Sales Summary</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold">{sales.summary.total_orders}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-primary-600">
                KSh {parseFloat(sales.summary.total_revenue || 0).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Average Order Value</p>
              <p className="text-2xl font-bold">
                KSh {parseFloat(sales.summary.average_order_value || 0).toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Low Stock Alerts */}
      {lowStock.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4 text-yellow-700">
            ⚠️ Low Stock Alerts
          </h2>
          <div className="space-y-3">
            {lowStock.map(product => (
              <div
                key={product.id}
                className="flex justify-between items-center p-3 bg-yellow-50 rounded"
              >
                <div>
                  <p className="font-medium">{product.name}</p>
                  <p className="text-sm text-gray-600">{product.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Stock</p>
                  <p className="font-bold text-yellow-700">{product.stock}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Feedback */}
      {stats?.recentFeedback && stats.recentFeedback.length > 0 && (
        <div className="card mt-8">
          <h2 className="text-xl font-semibold mb-4">Recent Feedback</h2>
          <div className="space-y-4">
            {stats.recentFeedback.map(feedback => (
              <div key={feedback.id} className="border-b pb-3">
                <div className="flex justify-between items-start mb-2">
                  <p className="font-medium">{feedback.user_name}</p>
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={i < feedback.rating ? 'text-yellow-500' : 'text-gray-300'}>
                        ★
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-sm text-gray-600">{feedback.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
