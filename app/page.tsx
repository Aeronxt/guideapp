'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    // Clear any stored credentials to prevent auto-login
    try {
      localStorage.removeItem('spensit_remember_me');
    } catch (e) {
      // Ignore errors
    }
    
    // If user reaches the home page, redirect to signin page
    // After signin, users will be redirected appropriately based on their brand status
    router.push('/auth/signin')
  }, [router])

  return null
}