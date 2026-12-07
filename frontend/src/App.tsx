

import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import ShoppingAssistant from './components/chat/ShoppingAssistant'
import { recordRecentlyViewedProduct } from './features/discovery/recentProducts'
import TestProducts from './services/TestProducts'
import Payment from './pages/Payment'
import Trust from './pages/Trust'
import Reviews from './pages/Reviews'
import BookingTools from './pages/BookingTools'
import Account from './pages/Account'
import StorefrontRequests from './pages/admin/StorefrontRequests'

import Home from './pages/Home'
import SmartShopping from './pages/SmartShopping'
import Products from './pages/products/Products'
import ClassicCasualJacket from './pages/products/ClassicCasualJacket'
import ClassicWhiteSneakers from './pages/products/ClassicWhiteSneakers'
import TraditionalElegance from './pages/products/TraditionalElegance'
import KitchenUtensilSet from './pages/products/KitchenUtensilSet'
import ModernCookwareSet from './pages/products/ModernCookwareSet'
import ModernLivingRoomSofa from './pages/products/ModernLivingRoomSofa'
import MinimalistWoodenChair from './pages/products/MinimalistWoodenChair'
import ModernWallDecoration from './pages/products/ModernWallDecoration'
import DecorativeGoldFloorLamp from './pages/products/DecorativeGoldLamp'
import LightingItemDetails from './pages/products/LightingItemDetails'
import BeautyMakeupSet from './pages/products/BeautyMakeupSet'
import BeautyItemDetails from './pages/products/BeautyItemDetails'
import ProductDetails from './pages/products/ProductDetails'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import MarketingDashboard from './pages/MarketingDashboard'
import VendorDashboard from './pages/VendorDashboard'
import ShippingDashboard from './pages/ShippingDashboard'
import InventoryDashboard from './pages/InventoryDashboard'
import AdminControlCenter, { type AdminTab } from './pages/AdminControlCenter'
import AdminLogin from './pages/auth/AdminLogin'
import AdminRoute from './features/admin/AdminRoute'
import { AdminAuthProvider } from './features/admin/AdminAuthContext'

const ScannerPage = lazy(() => import('./pages/ScannerPage'))

function ProtectedAdminArea({
  children,
  permission,
  superAdminOnly = false,
}: {
  children: ReactNode
  permission?: string
  superAdminOnly?: boolean
}) {
  return (
    <AdminAuthProvider>
      <AdminRoute permission={permission} superAdminOnly={superAdminOnly}>
        {children}
      </AdminRoute>
    </AdminAuthProvider>
  )
}

const adminSections: Record<string, AdminTab> = {
  overview: 'overview',
  health: 'health',
  shopping: 'shopping',
  commerce: 'commerce',
  sellers: 'commerce',
  social: 'social',
  staff: 'staff',
  audit: 'audit',
  'api-keys': 'keys',
  settings: 'settings',
  finance: 'finance',
  'super-app': 'finance',
}

function AdminControlCenterRoute({ initialTab = 'overview' }: { initialTab?: AdminTab }) {
  const { section } = useParams()
  const tab = section ? adminSections[section] ?? initialTab : initialTab

  return (
    <ProtectedAdminArea superAdminOnly>
      <AdminControlCenter key={tab} initialTab={tab} />
    </ProtectedAdminArea>
  )
}

function App() {
  const location = useLocation()

  useEffect(() => {
    recordRecentlyViewedProduct(location.pathname)
  }, [location.pathname])

  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/smart-shop" element={<SmartShopping />} />
        <Route path="/booking" element={<BookingTools />} />
        <Route path="/products/classic-casual-jacket" element={<ClassicCasualJacket />} />
        <Route path="/products/classic-white-sneakers" element={<ClassicWhiteSneakers />} />
        <Route path="/products/modern-cookware-set" element={<ModernCookwareSet />} />
        <Route path="/products/kitchen-utensil-set" element={<KitchenUtensilSet />} />
        <Route path="/products/modern-living-room-sofa" element={<ModernLivingRoomSofa />} />
        <Route path="/products/minimalist-wooden-chair" element={<MinimalistWoodenChair />} />
        <Route path="/products/modern-wall-decoration" element={<ModernWallDecoration />} />
        <Route path="/products/decorative-gold-lamp" element={<DecorativeGoldFloorLamp />} />
        <Route path="/products/lighting-item/:slug" element={<LightingItemDetails />} />
        <Route path="/products/beauty-makeup-set" element={<BeautyMakeupSet />} />
        <Route path="/products/beauty-item/:slug" element={<BeautyItemDetails />} />
        <Route path="/products/traditional-elegance" element={<TraditionalElegance />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account" element={<Account />} />
        <Route path="/test-products" element={<TestProducts />} />
        <Route path="/payment" element={<Payment />} />
        <Route
          path="/scanner"
          element={
            <Suspense fallback={<div className="p-8 text-center">Loading scanner…</div>}>
              <ScannerPage />
            </Suspense>
          }
        />
        <Route
          path="/owner-console"
          element={
            <AdminAuthProvider>
              <AdminLogin />
            </AdminAuthProvider>
          }
        />
        <Route path="/admin/login" element={<Navigate to="/" replace />} />
        <Route path="/admin/storefront-requests" element={<ProtectedAdminArea superAdminOnly><StorefrontRequests /></ProtectedAdminArea>} />
        <Route path="/admin" element={<AdminControlCenterRoute />} />
        <Route path="/admin/:section" element={<AdminControlCenterRoute />} />
        <Route path="/overview" element={<AdminControlCenterRoute initialTab="overview" />} />
        <Route path="/health" element={<AdminControlCenterRoute initialTab="health" />} />
        <Route path="/shopping" element={<AdminControlCenterRoute initialTab="shopping" />} />
        <Route path="/commerce" element={<AdminControlCenterRoute initialTab="commerce" />} />
        <Route path="/sellers" element={<AdminControlCenterRoute initialTab="commerce" />} />
        <Route path="/social" element={<AdminControlCenterRoute initialTab="social" />} />
        <Route path="/staff" element={<AdminControlCenterRoute initialTab="staff" />} />
        <Route path="/audit" element={<AdminControlCenterRoute initialTab="audit" />} />
        <Route path="/api-keys" element={<AdminControlCenterRoute initialTab="keys" />} />
        <Route path="/settings" element={<AdminControlCenterRoute initialTab="settings" />} />
        <Route path="/finance" element={<AdminControlCenterRoute initialTab="finance" />} />
        <Route path="/super-app" element={<AdminControlCenterRoute initialTab="finance" />} />
        <Route path="/trust" element={<Trust />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route
          path="/marketing"
          element={
            <ProtectedAdminArea permission="growth:view">
              <MarketingDashboard />
            </ProtectedAdminArea>
          }
        />
        <Route
          path="/seller"
          element={
            <ProtectedAdminArea permission="seller:view">
              <VendorDashboard />
            </ProtectedAdminArea>
          }
        />
        <Route
          path="/shipping"
          element={
            <ProtectedAdminArea permission="shipping:view">
              <ShippingDashboard />
            </ProtectedAdminArea>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedAdminArea permission="inventory:view">
              <InventoryDashboard />
            </ProtectedAdminArea>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!(
        location.pathname === '/admin' ||
        location.pathname.startsWith('/admin/') ||
        ['/owner-console', '/overview', '/health', '/shopping', '/commerce', '/sellers', '/social', '/staff', '/audit', '/api-keys', '/settings', '/finance', '/super-app', '/marketing', '/seller', '/shipping', '/inventory'].includes(location.pathname)
      ) && <ShoppingAssistant />}
    </>
  )
}

export default App

