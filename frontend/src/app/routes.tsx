import { createBrowserRouter } from 'react-router'
import HomePage from '../App'
import ProductsPage from '../pages/ProductsPage'
import ProductDetailPage from '../pages/ProductDetailPage'

export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/urunler', Component: ProductsPage },
  { path: '/urunler/:productId', Component: ProductDetailPage },
  { path: '*', Component: HomePage },
])
