"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';

// --- SVG Icon Components ---
const BackArrowIcon = () => (
  <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
  </svg>
);

const AnimatedCheckmark = ({ play }: { play: boolean }) => (
  <svg className="w-24 h-24 mb-4" viewBox="0 0 52 52">
    <circle className="stroke-current text-green-100" cx="26" cy="26" r="25" fill="none" strokeWidth="2"/>
    <path 
      className="stroke-current text-green-500 transition-[stroke-dashoffset] duration-700 ease-in-out"
      style={{ 
        strokeDasharray: 48, 
        strokeDashoffset: play ? 0 : 48 
      }} 
      fill="none" 
      strokeWidth="3" 
      d="M14.1 27.2l7.1 7.2 16.7-16.8"
    />
  </svg>
);

function JoinTeamContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, signUp, signUpWithInvitation, signIn, joinBrand, profile, brand } = useAuth();
  const { toast } = useToast();

  // Get invitation parameters
  const token = searchParams.get('token');
  const brandId = searchParams.get('brand');
  const role = searchParams.get('role') || 'member';
  const invitedEmail = searchParams.get('email');
  const autoJoin = searchParams.get('auto') === 'true';

  // UI state management
  const [step, setStep] = useState('invitation'); // 'invitation', 'name', 'email', 'password', 'final'
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isExistingUser, setIsExistingUser] = useState(false);

  // Animation states for final screen
  const [showFinalContent, setShowFinalContent] = useState(false);
  const [showDashboardButton, setShowDashboardButton] = useState(false);

  // Get team name from brand data or use default
  const teamName = brand?.name || 'this team';

  // Auto-join logic for authenticated users
  useEffect(() => {
    // If user is already authenticated and has no brand, join the brand directly
    if (user && profile && !profile.brand_id && brandId && (autoJoin || token)) {
      handleJoinBrand();
    }
    
    // If this is a Supabase invitation flow (no token but has brand and user metadata)
    if (user && user.user_metadata && user.user_metadata.brand_id && !profile?.brand_id) {
      const metadataBrandId = user.user_metadata.brand_id;
      const metadataRole = user.user_metadata.role || 'member';
      
      // Join the brand from user metadata
      joinBrandFromMetadata(metadataBrandId, metadataRole);
    }
  }, [user, profile, brandId, autoJoin, token]);

  // Animation effect for final screen
  useEffect(() => {
    if (step === 'final') {
      setShowFinalContent(false);
      setShowDashboardButton(false);
      const timer1 = setTimeout(() => setShowFinalContent(true), 100);
      const timer2 = setTimeout(() => setShowDashboardButton(true), 1500);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, [step]);

  const joinBrandFromMetadata = async (metadataBrandId: string, metadataRole: string) => {
    try {
      const { error } = await joinBrand(metadataBrandId, metadataRole);
      
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        setStep('final');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred while joining the team",
        variant: "destructive",
      });
    }
  };

  const handleJoinBrand = async () => {
    if (!brandId) return;
    
    try {
      const { error } = await joinBrand(brandId, role);
      
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        setStep('final');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred while joining the team",
        variant: "destructive",
      });
    }
  };

  const handleNextStep = async () => {
    if (step === 'invitation') {
      if (isExistingUser) {
        setStep('password'); // Skip name collection for existing users
      } else {
        setStep('name');
      }
    } else if (step === 'name' && name.trim()) {
      setStep('email');
    } else if (step === 'email') {
      setStep('password');
    } else if (step === 'password' && password.trim()) {
      await handleSignup();
    } else if (step === 'final') {
      router.push('/dashboard');
    }
  };

  const handleSignup = async () => {
    if (!brandId) {
      toast({
        title: "Error",
        description: "Invalid invitation link",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    
    try {
      if (isExistingUser) {
        // Sign in existing user
        const { error: signInError } = await signIn(invitedEmail || '', password);
        
        if (signInError) {
          toast({
            title: "Error",
            description: signInError.message,
            variant: "destructive",
          });
          setLoading(false);
          return;
        }
        
        // After successful sign in, join the brand
        await handleJoinBrand();
        
      } else {
        // Sign up new user with invitation data
        const { error: signUpError } = await signUpWithInvitation(
          invitedEmail || '', 
          password, 
          name, 
          brandId, 
          role
        );
        
        if (signUpError) {
          toast({
            title: "Error",
            description: signUpError.message,
            variant: "destructive",
          });
          setLoading(false);
          return;
        }
        
        toast({
          title: "Success",
          description: "Account created! Please check your email to verify your account. Once verified, you'll automatically be added to the team.",
        });
        
        setStep('final');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 'final') setStep('password');
    else if (step === 'password') {
      if (isExistingUser) {
        setStep('invitation');
      } else {
        setStep('email');
      }
    }
    else if (step === 'email') setStep('name');
    else if (step === 'name') setStep('invitation');
  };
  
  const getTitle = () => {
    switch(step) {
      case 'invitation': return `You've been invited to join ${teamName}`;
      case 'name': return "Create your account. What's your name?";
      case 'email': return 'Is this the correct email address?';
      case 'password': return isExistingUser ? 'Enter your password to continue.' : 'Create a secure password.';
      case 'final': return `Welcome to the team${name ? `, ${name}` : ''}!`;
      default: return '';
    }
  };
  
  const renderCurrentStep = () => {
    if (step === 'invitation') {
      return (
        <div className="space-y-6">
          <div className="flex items-center space-x-2 justify-center">
            <input
              id="isExistingUser"
              type="checkbox"
              checked={isExistingUser}
              onChange={(e) => setIsExistingUser(e.target.checked)}
              className="rounded"
            />
            <label htmlFor="isExistingUser" className="text-sm text-gray-600">
              I already have an account
            </label>
          </div>
          <button 
            onClick={handleNextStep} 
            className="px-12 py-4 mt-8 text-lg font-bold text-white bg-gradient-to-r from-purple-500 to-blue-600 rounded-full hover:opacity-90 transform hover:scale-105 transition-transform shadow-lg"
          >
            Accept Invitation
          </button>
        </div>
      );
    }
    
    const accountCreationSteps = ['name', 'email', 'password'];
    if (accountCreationSteps.includes(step)) {
      return (
        <>
          <div className="relative w-full max-w-md my-4 h-12 flex items-center justify-center">
            {step === 'name' && (
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                placeholder="type here" 
                autoFocus 
                className="w-full h-full text-center text-3xl md:text-4xl font-light text-gray-800 bg-transparent focus:outline-none placeholder-gray-300" 
                style={{ caretColor: '#60A5FA' }} 
              />
            )}
            {step === 'email' && (
              <p className="text-3xl md:text-4xl font-light text-gray-800">{invitedEmail}</p>
            )}
            {step === 'password' && (
              <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder={isExistingUser ? "enter your password" : "type password"} 
                autoFocus 
                className="w-full h-full text-center text-3xl md:text-4xl font-light text-gray-800 bg-transparent focus:outline-none placeholder-gray-300" 
                style={{ caretColor: '#60A5FA' }} 
              />
            )}
          </div>
          <button 
            onClick={handleNextStep} 
            disabled={loading}
            className="px-12 py-4 mt-4 text-lg font-bold text-white bg-gradient-to-r from-purple-500 to-blue-600 rounded-full hover:opacity-90 transform hover:scale-105 transition-transform shadow-lg disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Continue'}
          </button>
        </>
      );
    }

    return null;
  };

  // Handle invalid invitation
  if (!brandId || (!token && !autoJoin && !invitedEmail)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Invalid Invitation</h1>
          <p className="text-gray-600 mb-4">This invitation link is invalid or has expired.</p>
          <button 
            onClick={() => router.push('/')} 
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  // If user is already authenticated and has a brand
  if (user && profile?.brand_id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Already in a Team</h1>
          <p className="text-gray-600 mb-4">You already belong to a brand. You can only be part of one brand at a time.</p>
          <button 
            onClick={() => router.push('/dashboard')} 
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-white font-sans min-h-screen w-full">
      <div className={`relative z-10 flex flex-col min-h-screen px-4 sm:px-6 lg:px-8 transition-opacity duration-500 ${step === 'final' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        {/* --- Header --- */}
        <header className="py-6">
          <div className="flex items-center justify-end max-w-7xl mx-auto">
            <button className="px-4 py-2 text-sm font-semibold text-gray-600 border border-gray-300 rounded-full hover:bg-gray-100 transition-colors">
              Help
            </button>
          </div>
        </header>

        {/* --- Main Content --- */}
        <main className="flex-grow flex flex-col items-center justify-center text-center py-12">
          <div className="relative flex items-center justify-center w-full max-w-4xl">
            {step !== 'invitation' && (
              <button 
                onClick={handleBack} 
                className="absolute left-0 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-gray-100"
              >
                <BackArrowIcon />
              </button>
            )}
            <h1 className={`text-4xl md:text-5xl font-bold text-gray-800 mb-4 text-center ${step !== 'invitation' ? 'px-12' : ''}`}>
              {getTitle()}
            </h1>
          </div>

          {renderCurrentStep()}
        </main>

        {/* --- Footer --- */}
        <footer className="py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between text-sm text-gray-500 max-w-7xl mx-auto">
            <p className="mb-2 sm:mb-0">&copy; 2025 Spensit</p>
            <div className="flex space-x-4">
              <a href="#" className="hover:text-gray-800">Privacy Policy</a>
              <a href="#" className="hover:text-gray-800">Terms of Service</a>
            </div>
          </div>
        </footer>
      </div>

      {/* --- Final Screen --- */}
      <div className={`fixed inset-0 bg-white z-20 flex flex-col items-center justify-center transition-opacity duration-500 ${step === 'final' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <div className={`transition-all duration-700 ${showFinalContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}`}>
          <AnimatedCheckmark play={showFinalContent} />
        </div>
        <h1 className={`text-4xl md:text-5xl font-bold text-gray-800 mt-4 text-center max-w-2xl transition-all duration-700 delay-300 ${showFinalContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}`}>
          {getTitle()}
        </h1>
        <button 
          onClick={handleNextStep}
          className={`px-12 py-4 mt-12 text-lg font-bold text-white bg-gradient-to-r from-purple-500 to-blue-600 rounded-full hover:opacity-90 transform hover:scale-105 transition-opacity duration-500 ${showDashboardButton ? 'opacity-100' : 'opacity-0'}`}
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
}

export default function JoinTeamPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <JoinTeamContent />
    </Suspense>
  );
}