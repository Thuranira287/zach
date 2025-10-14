import { Link } from 'react-router-dom'
import { ShoppingCart, Star } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'

const ProductCard = ({ product, onAddToCart }) => {
  const [isAdding, setIsAdding] = useState(false)

  const handleAddToCart = async () => {
    if (isAdding) return
    
    setIsAdding(true)
    try {
      await onAddToCart(product)
      toast.success('Added to cart!')
    } catch (error) {
      toast.error('Failed to add to cart')
    } finally {
      setIsAdding(false)
    }
  }

  const renderStars = (rating) => {
    const stars = []
    const fullStars = Math.floor(rating)
    const hasHalfStar = rating % 1 !== 0

    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />)
    }

    if (hasHalfStar) {
      stars.push(<Star key="half" className="h-4 w-4 fill-yellow-400/50 text-yellow-400" />)
    }

    const emptyStars = 5 - Math.ceil(rating)
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<Star key={`empty-${i}`} className="h-4 w-4 text-gray-300" />)
    }

    return stars
  }

  return (
    <div className="card overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Product Image */}
      <div className="relative h-48 bg-gray-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <ShoppingCart className="h-12 w-12" />
          </div>
        )}
        
        {/* Stock Badge */}
        {product.stock_quantity <= 5 && (
          <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
            Low Stock
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-800 mb-2 line-clamp-2">
          {product.name}
        </h3>
        
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {product.description}
        </p>

        {/* Rating */}
        {product.average_rating && (
          <div className="flex items-center space-x-1 mb-3">
            <div className="flex">
              {renderStars(product.average_rating)}
            </div>
            <span className="text-sm text-gray-600">
              ({product.review_count || 0})
            </span>
          </div>
        )}

        {/* Price and Add to Cart */}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-primary-600">
              KES {product.price?.toLocaleString()}
            </span>
            {product.original_price && product.original_price > product.price && (
              <span className="text-sm text-gray-500 line-through ml-2">
                KES {product.original_price.toLocaleString()}
              </span>
            )}
          </div>
          
          <button
            onClick={handleAddToCart}
            disabled={isAdding || product.stock_quantity === 0}
            className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              product.stock_quantity === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : isAdding
                ? 'bg-primary-400 text-white cursor-not-allowed'
                : 'bg-primary-600 hover:bg-primary-700 text-white'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>
              {product.stock_quantity === 0 
                ? 'Out of Stock' 
                : isAdding 
                ? 'Adding...' 
                : 'Add to Cart'
              }
            </span>
          </button>
        </div>

        {/* Stock Info */}
        <div className="mt-2 text-xs text-gray-500">
          {product.stock_quantity > 0 
            ? `${product.stock_quantity} in stock`
            : 'Out of stock'
          }
        </div>
      </div>

      {/* View Details Link */}
      <div className="px-4 pb-4">
        <Link
          to={`/product/${product.id}`}
          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
        >
          View Details →
        </Link>
      </div>
    </div>
  )
}

export default ProductCard