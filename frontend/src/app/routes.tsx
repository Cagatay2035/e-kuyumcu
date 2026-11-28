import {AuthPage, SellerPage, AdminPage, DecisionPage} from '../pages/PlatformPages'
import { createBrowserRouter } from 'react-router'
import HomePage from '../App'
import ProductsPage from '../pages/ProductsPage'
import ProductDetailPage from '../pages/ProductDetailPage'
import ComparisonPage from '../pages/ComparisonPage'

export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/urunler', Component: ProductsPage },
  { path: '/urunler/:productId', Component: ProductDetailPage },
  { path: '/karsilastirma', Component: ComparisonPage },
  { path: '/giris', Component: AuthPage },
  { path: '/satici', Component: SellerPage },
  { path: '/yonetici', Component: AdminPage },
  { path: '/karar-destek', Component: DecisionPage },
  { path: '*', Component: HomePage },
])