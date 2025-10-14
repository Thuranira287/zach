import { Link } from 'react-router-dom';

function ProductCard({ product, onAddToCart }) {
  const handleAddToCart = (e) => {
    e.preventDefault();
    onAddToCart(product);
  };

  return (
    <Link to={`/product/${product.id}`} className="card hover:shadow-xl transition-shadow duration-200">
      {/* Product Image */}
      <div className="relative h-48 mb-4 overflow-hidden rounded-lg bg-gray-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}
        
        {/* Stock badge */}
        {product.stock < 10 && product.stock > 0 && (
          <span className="absolute top-2 right-2 badge badge-warning">
            Low Stock
          </span>
        )}
        {product.stock === 0 && (
          <span className="absolute top-2 right-2 badge badge-danger">
            Out of Stock
          </span>
        )}
      </div>

      {/* Product Info */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-gray-900 truncate">{product.name}</h3>
        
        {product.category && (
          <span className="inline-block text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {product.category}
          </span>
        )}

        <p className="text-sm text-gray-600 line-clamp-2">
          {product.description || 'No description available'}
        </p>

        <div className="flex items-center justify-between pt-2">
          <span className="text-2xl font-bold text-primary-600">
            KSh {parseFloat(product.price).toFixed(2)}
          </span>
          <span className="text-sm text-gray-500">
            Stock: {product.stock}
          </span>
        </div>

        {/* Add to Cart Button */}
        <button
          onClick={handleAddToCart}
          disabled={product.stock === 0}
          className="w-full btn btn-primary mt-4"
        >
          {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </Link>
  );
}

export default ProductCard;
