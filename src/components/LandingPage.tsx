import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, ArrowRight, Play, Star, Users, Clock, Shield, TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleStartTrial = () => {
    navigate('/dashboard');
  };

  const handleSignIn = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/dashboard'); // This will trigger the ProtectedRoute and show login
    }
  };

  const handleDemo = () => {
    navigate('/dashboard');
  };

  const handleLogout = () => {
    logout();
    // The component will re-render automatically when user state changes
  };

  // Show loading while auth is being checked
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[#053d7b] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation - Clean white with logo colors */}
      <nav className="bg-white/95 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 flex items-center justify-center bg-[#053d7b] rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                <img 
                  src="/logo.png" 
                  alt="PlanMate AI Logo" 
                  className="w-8 h-8 object-contain rounded-lg"
                />
              </div>
              <span className="text-2xl font-bold">
                <span className="text-[#053d7b]">Plan</span>
                <span className="ml-1 text-[#053d7b]">Mate</span>
                <span className="ml-1 text-[#fdbd28]">AI</span>
              </span>
            </div>
            <div className="hidden md:flex items-center space-x-12">
              <a href="#features" className="text-[#053d7b] hover:text-[#fdbd28] transition-colors font-medium">Features</a>
              <a href="#pricing" className="text-[#053d7b] hover:text-[#fdbd28] transition-colors font-medium">Pricing</a>
              {user ? (
                <div className="flex items-center space-x-4">
                  <span className="text-[#053d7b] font-medium">Welcome, {user.name}</span>
                  <Button 
                    className="bg-[#053d7b] hover:bg-[#042f5e] text-white shadow-sm font-medium"
                    onClick={handleSignIn}
                  >
                    Go to Dashboard
                  </Button>
                  <Button 
                    variant="outline" 
                    className="border-[#053d7b] text-[#053d7b] hover:bg-[#f8fafc] font-medium"
                    onClick={handleLogout}
                  >
                    Logout
                  </Button>
                </div>
              ) : (
                <>
                  <Button 
                    variant="outline" 
                    className="border-[#053d7b] text-[#053d7b] hover:bg-[#f8fafc] font-medium"
                    onClick={handleSignIn}
                  >
                    Sign In
                  </Button>
                  <Button 
                    className="bg-[#053d7b] hover:bg-[#042f5e] text-white shadow-sm font-medium"
                    onClick={handleStartTrial}
                  >
                    Start Free Trial
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section - Stunning gradient with floating elements */}
      <section className="relative pt-24 pb-32 px-6 lg:px-8 bg-gradient-to-br from-[#053d7b] via-[#074a8f] to-[#0a5aa3] overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-br from-[#fdbd28]/30 to-[#f59e0b]/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-gradient-to-tr from-blue-400/20 to-indigo-300/10 rounded-full blur-2xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-gradient-to-br from-[#fdbd28]/20 to-orange-200/10 rounded-full blur-xl animate-pulse delay-500"></div>
          <div className="absolute bottom-1/4 left-1/3 w-48 h-48 bg-gradient-to-tr from-white/10 to-blue-200/5 rounded-full blur-xl animate-pulse delay-700"></div>
        </div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center space-y-10">
            <div className="animate-fade-in-up">
              <Badge variant="secondary" className="bg-gradient-to-r from-[#fdbd28]/30 to-[#f59e0b]/20 text-[#fdbd28] border-[#fdbd28]/40 font-semibold px-6 py-3 text-sm backdrop-blur-sm shadow-lg hover:shadow-xl transition-all transform hover:scale-105">
                ✨ Trusted by 500+ Architecture Firms Worldwide
              </Badge>
            </div>
            
            <div className="space-y-8 animate-fade-in-up delay-200">
              <h1 className="text-5xl md:text-7xl lg:text-8xl font-extrabold text-white leading-[0.9] tracking-tight">
                <span className="bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">Transform</span>
                <br />
                <span className="text-white">Building Plans Into</span>
                <br />
                <span className="bg-gradient-to-r from-[#fdbd28] via-[#f59e0b] to-[#fdbd28] bg-clip-text text-transparent animate-gradient bg-300% bg-pos-0 hover:bg-pos-100 transition-all duration-1000">Smart Insights</span>
              </h1>
              
              <p className="text-xl md:text-2xl lg:text-3xl text-white/95 max-w-4xl mx-auto leading-relaxed font-medium">
                <span className="text-[#fdbd28] font-bold">80% faster</span> plan reviews. 
                <span className="text-white">Catch issues before they become</span> 
                <span className="text-[#fdbd28] font-bold">costly mistakes</span>.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center pt-8 animate-fade-in-up delay-400">
              <Button 
                size="lg" 
                className="group bg-gradient-to-r from-white to-blue-50 text-[#053d7b] hover:from-[#fdbd28] hover:to-[#f59e0b] hover:text-white px-12 py-5 text-xl font-bold shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 hover:-translate-y-1 rounded-2xl border-2 border-white/20"
                onClick={handleStartTrial}
              >
                {user ? '🚀 Go to Dashboard' : '🚀 Start Free Trial'}
                <ArrowRight className="ml-3 h-6 w-6 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="group border-2 border-white/80 text-white hover:bg-white/10 hover:border-[#fdbd28] px-12 py-5 text-xl font-bold backdrop-blur-sm rounded-2xl transition-all duration-300 transform hover:scale-105"
                onClick={handleDemo}
              >
                <Play className="mr-3 h-6 w-6 group-hover:scale-110 transition-transform" />
                {user ? '🎬 Explore Features' : '🎬 Watch Demo'}
              </Button>
            </div>
            
            <div className="pt-4 animate-fade-in-up delay-600">
              <p className="text-white/90 font-semibold text-lg">
                {user ? '👋 Welcome back! Access your projects and AI tools.' : '💎 No credit card required • 🎁 14-day free trial • ⚡ Setup in 2 minutes'}
              </p>
            </div>
            
            {/* Floating satisfaction badges */}
            <div className="flex justify-center space-x-8 pt-8 animate-fade-in-up delay-800">
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 border border-white/20">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 text-[#fdbd28] fill-current" />
                  ))}
                </div>
                <span className="text-white font-semibold text-sm">4.9/5 Rating</span>
              </div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 border border-white/20">
                <Users className="h-4 w-4 text-[#fdbd28]" />
                <span className="text-white font-semibold text-sm">10K+ Users</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Section - Interactive preview */}
      <section className="py-24 bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/50 relative overflow-hidden">
        {/* Subtle background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 right-20 w-64 h-64 bg-gradient-to-br from-[#053d7b]/5 to-[#fdbd28]/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-20 w-80 h-80 bg-gradient-to-tr from-blue-100/30 to-indigo-100/20 rounded-full blur-2xl"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <div className="text-center mb-20 space-y-8">
            <div className="inline-block">
              <Badge className="bg-gradient-to-r from-[#053d7b] to-[#074a8f] text-white px-6 py-2 text-sm font-semibold rounded-full shadow-lg">
                🤖 AI-Powered Analysis
              </Badge>
            </div>
            <h2 className="text-4xl md:text-6xl font-extrabold bg-gradient-to-r from-[#053d7b] via-[#074a8f] to-[#053d7b] bg-clip-text text-transparent leading-tight">
              See Magic Happen in Real-Time
            </h2>
            <p className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto leading-relaxed font-medium">
              Watch your building plans transform into <span className="text-[#fdbd28] font-bold">actionable insights</span> in seconds
            </p>
          </div>
          
          <div className="bg-gradient-to-br from-white to-blue-50/50 rounded-3xl shadow-2xl overflow-hidden border border-blue-200/50 backdrop-blur-sm transform hover:scale-[1.02] transition-all duration-500">
            <div className="bg-gradient-to-r from-[#053d7b] to-[#074a8f] p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-4 h-4 bg-red-400 rounded-full animate-pulse"></div>
                  <div className="w-4 h-4 bg-yellow-400 rounded-full animate-pulse delay-200"></div>
                  <div className="w-4 h-4 bg-green-400 rounded-full animate-pulse delay-400"></div>
                  <span className="text-white font-bold ml-6 text-lg">🏗️ PlanMate AI Dashboard</span>
                </div>
                <div className="flex items-center space-x-2 bg-white/20 rounded-full px-4 py-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-white text-sm font-semibold">Live</span>
                </div>
              </div>
            </div>
            
            <div className="h-[32rem] bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/20 relative overflow-hidden">
              {/* Mock dashboard interface */}
              <div className="absolute inset-0 p-8">
                {/* Header stats */}
                <div className="grid grid-cols-3 gap-6 mb-8">
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-blue-100">
                    <div className="text-2xl font-bold text-[#053d7b]">⚡ 2.3s</div>
                    <div className="text-gray-600 font-medium">Analysis Time</div>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-green-100">
                    <div className="text-2xl font-bold text-green-600">✅ 12</div>
                    <div className="text-gray-600 font-medium">Issues Found</div>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-[#fdbd28]/30">
                    <div className="text-2xl font-bold text-[#fdbd28]">💰 $15K</div>
                    <div className="text-gray-600 font-medium">Potential Savings</div>
                  </div>
                </div>
                
                {/* Mock floor plan */}
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-gray-200 relative overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-[#053d7b]">📋 Floor Plan Analysis</h3>
                    <div className="flex space-x-2">
                      <div className="w-3 h-3 bg-red-400 rounded-full animate-ping"></div>
                      <span className="text-sm text-gray-600 font-medium">Processing...</span>
                    </div>
                  </div>
                  
                  {/* Simplified floor plan mockup */}
                  <div className="h-48 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl border-2 border-dashed border-[#053d7b]/30 relative overflow-hidden">
                    {/* Mock rooms */}
                    <div className="absolute top-4 left-4 w-20 h-16 bg-white/60 border border-[#053d7b]/50 rounded flex items-center justify-center">
                      <span className="text-xs font-medium text-[#053d7b]">Room A</span>
                    </div>
                    <div className="absolute top-4 right-4 w-24 h-20 bg-white/60 border border-[#053d7b]/50 rounded flex items-center justify-center">
                      <span className="text-xs font-medium text-[#053d7b]">Room B</span>
                    </div>
                    <div className="absolute bottom-4 left-4 w-28 h-20 bg-white/60 border border-[#053d7b]/50 rounded flex items-center justify-center">
                      <span className="text-xs font-medium text-[#053d7b]">Room C</span>
                    </div>
                    
                    {/* AI annotation bubbles */}
                    <div className="absolute top-8 right-8 w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
                    <div className="absolute bottom-8 left-16 w-4 h-4 bg-yellow-500 rounded-full animate-pulse delay-300"></div>
                    <div className="absolute top-16 left-32 w-4 h-4 bg-green-500 rounded-full animate-pulse delay-600"></div>
                  </div>
                  
                  {/* AI insights panel */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-gray-700 font-medium">⚠️ Structural load concern detected</span>
                    </div>
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-gray-700 font-medium">🔍 Code compliance check needed</span>
                    </div>
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-gray-700 font-medium">✅ Optimal room layout confirmed</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Call to action overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#053d7b]/95 via-transparent to-transparent flex items-end justify-center pb-8">
                <div className="text-center space-y-4">
                  <h3 className="text-2xl font-bold text-white">🎯 Experience the Power</h3>
                  <p className="text-white/90 text-lg max-w-md">See how AI transforms your workflow</p>
                  <Button 
                    className="group bg-gradient-to-r from-[#fdbd28] to-[#f59e0b] hover:from-[#f59e0b] hover:to-[#fdbd28] text-white text-lg px-8 py-4 font-bold shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 rounded-2xl"
                    onClick={handleDemo}
                  >
                    🚀 Launch Interactive Demo
                    <ArrowRight className="ml-3 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section - Dynamic cards */}
      <section id="features" className="py-24 bg-white relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-white to-indigo-50/30"></div>
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <div className="text-center mb-20 space-y-8">
            <div className="inline-block">
              <Badge className="bg-gradient-to-r from-[#fdbd28] to-[#f59e0b] text-white px-6 py-2 text-sm font-bold rounded-full shadow-lg transform hover:scale-105 transition-all">
                🔥 Game-Changing Features
              </Badge>
            </div>
            <h2 className="text-4xl md:text-6xl font-extrabold bg-gradient-to-r from-[#053d7b] via-[#074a8f] to-[#053d7b] bg-clip-text text-transparent leading-tight">
              Built for the Future of Construction
            </h2>
            <p className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto leading-relaxed font-medium">
              Every tool you need to <span className="text-[#fdbd28] font-bold">revolutionize</span> your planning workflow
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 - Enhanced with gradients and animations */}
            <Card className="group border-2 border-transparent bg-gradient-to-br from-white to-blue-50/50 hover:border-[#053d7b] hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 transform cursor-pointer overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-[#053d7b]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="pb-6 relative z-10">
                <div className="w-20 h-20 bg-gradient-to-br from-[#053d7b] to-[#074a8f] rounded-3xl flex items-center justify-center mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300 group-hover:scale-110">
                  <CheckCircle className="h-10 w-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-[#053d7b] group-hover:text-[#042f5e] transition-colors">🧠 AI Plan Analysis</CardTitle>
                <CardDescription className="text-gray-700 text-lg leading-relaxed font-medium">
                  Instantly spot <span className="text-[#fdbd28] font-bold">structural issues</span>, code violations, and design inconsistencies with cutting-edge AI
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-2 border-transparent bg-gradient-to-br from-white to-yellow-50/50 hover:border-[#fdbd28] hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 transform cursor-pointer overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-[#fdbd28]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="pb-6 relative z-10">
                <div className="w-20 h-20 bg-gradient-to-br from-[#fdbd28] to-[#f59e0b] rounded-3xl flex items-center justify-center mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300 group-hover:scale-110">
                  <TrendingUp className="h-10 w-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-[#053d7b] group-hover:text-[#042f5e] transition-colors">💰 Smart Estimation</CardTitle>
                <CardDescription className="text-gray-700 text-lg leading-relaxed font-medium">
                  Get <span className="text-[#fdbd28] font-bold">99% accurate</span> material lists and cost estimates generated automatically in seconds
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-2 border-transparent bg-gradient-to-br from-white to-indigo-50/50 hover:border-[#053d7b] hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 transform cursor-pointer overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-[#053d7b]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="pb-6 relative z-10">
                <div className="w-20 h-20 bg-gradient-to-br from-[#053d7b] to-[#074a8f] rounded-3xl flex items-center justify-center mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300 group-hover:scale-110">
                  <Users className="h-10 w-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-[#053d7b] group-hover:text-[#042f5e] transition-colors">👥 Team Collaboration</CardTitle>
                <CardDescription className="text-gray-700 text-lg leading-relaxed font-medium">
                  Keep architects, contractors, and stakeholders <span className="text-[#fdbd28] font-bold">perfectly aligned</span> in real-time
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-2 border-transparent bg-gradient-to-br from-white to-green-50/50 hover:border-[#fdbd28] hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 transform cursor-pointer overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-[#fdbd28]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="pb-6 relative z-10">
                <div className="w-20 h-20 bg-gradient-to-br from-[#fdbd28] to-[#f59e0b] rounded-3xl flex items-center justify-center mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300 group-hover:scale-110">
                  <Clock className="h-10 w-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-[#053d7b] group-hover:text-[#042f5e] transition-colors">⚡ Lightning Fast</CardTitle>
                <CardDescription className="text-gray-700 text-lg leading-relaxed font-medium">
                  Upload any format and get analysis results in <span className="text-[#fdbd28] font-bold">under 3 seconds</span>, not hours
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-2 border-transparent bg-gradient-to-br from-white to-purple-50/50 hover:border-[#053d7b] hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 transform cursor-pointer overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-[#053d7b]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="pb-6 relative z-10">
                <div className="w-20 h-20 bg-gradient-to-br from-[#053d7b] to-[#074a8f] rounded-3xl flex items-center justify-center mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300 group-hover:scale-110">
                  <Shield className="h-10 w-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-[#053d7b] group-hover:text-[#042f5e] transition-colors">🔒 Bank-Grade Security</CardTitle>
                <CardDescription className="text-gray-700 text-lg leading-relaxed font-medium">
                  <span className="text-[#fdbd28] font-bold">Military-level</span> encryption ensures your sensitive plans remain completely confidential
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-2 border-transparent bg-gradient-to-br from-white to-pink-50/50 hover:border-[#fdbd28] hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 transform cursor-pointer overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-[#fdbd28]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="pb-6 relative z-10">
                <div className="w-20 h-20 bg-gradient-to-br from-[#fdbd28] to-[#f59e0b] rounded-3xl flex items-center justify-center mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300 group-hover:scale-110">
                  <Star className="h-10 w-10 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold text-[#053d7b] group-hover:text-[#042f5e] transition-colors">✨ Quality Assurance</CardTitle>
                <CardDescription className="text-gray-700 text-lg leading-relaxed font-medium">
                  Automated checks ensure plans meet <span className="text-[#fdbd28] font-bold">all industry standards</span> and building codes
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section - Dynamic animated stats */}
      <section className="py-24 bg-gradient-to-br from-[#053d7b] via-[#074a8f] to-[#0a5aa3] relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 right-20 w-72 h-72 bg-gradient-to-br from-[#fdbd28]/20 to-[#f59e0b]/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 left-20 w-64 h-64 bg-gradient-to-tr from-white/10 to-blue-200/5 rounded-full blur-2xl animate-pulse delay-1000"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 text-center relative z-10">
          <div className="mb-20 space-y-8">
            <div className="inline-block">
              <Badge className="bg-white/20 backdrop-blur-sm text-white border border-white/30 px-6 py-2 text-sm font-bold rounded-full">
                🏆 Industry Leading Results
              </Badge>
            </div>
            <h2 className="text-4xl md:text-6xl font-extrabold text-white leading-tight">
              Numbers That Speak <br />
              <span className="bg-gradient-to-r from-[#fdbd28] via-[#f59e0b] to-[#fdbd28] bg-clip-text text-transparent">Volumes</span>
            </h2>
            <p className="text-xl md:text-2xl text-white/90 max-w-3xl mx-auto leading-relaxed font-medium">
              See the <span className="text-[#fdbd28] font-bold">massive impact</span> PlanMate AI is making across the construction industry
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            <div className="group">
              <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 transform hover:scale-105 hover:-translate-y-2">
                <div className="text-5xl md:text-7xl font-extrabold text-white mb-4 group-hover:scale-110 transition-transform duration-300">
                  10K+
                </div>
                <div className="text-white/90 text-xl font-bold">📊 Plans Analyzed</div>
                <div className="text-white/70 text-sm mt-2">And counting every day</div>
              </div>
            </div>
            <div className="group">
              <div className="bg-gradient-to-br from-[#fdbd28]/20 to-[#f59e0b]/10 backdrop-blur-sm rounded-3xl p-8 border border-[#fdbd28]/30 hover:from-[#fdbd28]/30 hover:to-[#f59e0b]/20 transition-all duration-300 transform hover:scale-105 hover:-translate-y-2">
                <div className="text-5xl md:text-7xl font-extrabold text-[#fdbd28] mb-4 group-hover:scale-110 transition-transform duration-300">
                  80%
                </div>
                <div className="text-white/90 text-xl font-bold">⚡ Time Reduction</div>
                <div className="text-white/70 text-sm mt-2">From days to hours</div>
              </div>
            </div>
            <div className="group">
              <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/20 hover:bg-white/15 transition-all duration-300 transform hover:scale-105 hover:-translate-y-2">
                <div className="text-5xl md:text-7xl font-extrabold text-white mb-4 group-hover:scale-110 transition-transform duration-300">
                  95%
                </div>
                <div className="text-white/90 text-xl font-bold">🎯 Issue Detection</div>
                <div className="text-white/70 text-sm mt-2">Catch problems early</div>
              </div>
            </div>
            <div className="group">
              <div className="bg-gradient-to-br from-[#fdbd28]/20 to-[#f59e0b]/10 backdrop-blur-sm rounded-3xl p-8 border border-[#fdbd28]/30 hover:from-[#fdbd28]/30 hover:to-[#f59e0b]/20 transition-all duration-300 transform hover:scale-105 hover:-translate-y-2">
                <div className="text-5xl md:text-7xl font-extrabold text-[#fdbd28] mb-4 group-hover:scale-110 transition-transform duration-300">
                  500+
                </div>
                <div className="text-white/90 text-xl font-bold">😍 Happy Clients</div>
                <div className="text-white/70 text-sm mt-2">Building the future</div>
              </div>
            </div>
          </div>
          
          {/* Trust indicators */}
          <div className="mt-16 pt-8 border-t border-white/20">
            <p className="text-white/80 text-lg font-semibold mb-6">Trusted by leading companies worldwide</p>
            <div className="flex justify-center items-center space-x-8 opacity-60">
              <div className="text-white font-bold text-lg">BuildCorp</div>
              <div className="text-white font-bold text-lg">Metro Construction</div>
              <div className="text-white font-bold text-lg">Skyline Architects</div>
              <div className="text-white font-bold text-lg">+ 497 others</div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials - Clean white */}
      <section id="testimonials" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-20 space-y-6">
            <h2 className="text-4xl md:text-5xl font-bold text-[#053d7b] tracking-tight">
              What Our Clients Say
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-gray-200 bg-white shadow-lg hover:shadow-xl transition-shadow hover:border-[#fdbd28]">
              <CardContent className="pt-8 space-y-6">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-[#fdbd28] fill-current" />
                  ))}
                </div>
                <p className="text-gray-700 text-base leading-relaxed">
                  "PlanMate AI has revolutionized our review process. What used to take days now takes hours. 
                  The AI catches issues we might have missed, saving us thousands."
                </p>
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-[#053d7b]/10 rounded-full flex items-center justify-center">
                    <span className="text-[#053d7b] font-bold">SJ</span>
                  </div>
                  <div>
                    <div className="font-bold text-[#053d7b]">Sarah Johnson</div>
                    <div className="text-gray-600">Senior Architect, BuildCorp</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white shadow-lg hover:shadow-xl transition-shadow hover:border-[#fdbd28]">
              <CardContent className="pt-8 space-y-6">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-[#fdbd28] fill-current" />
                  ))}
                </div>
                <p className="text-gray-700 text-base leading-relaxed">
                  "The material estimation feature is incredibly accurate. It has helped us reduce waste 
                  and improve our project margins significantly."
                </p>
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-[#fdbd28]/10 rounded-full flex items-center justify-center">
                    <span className="text-[#fdbd28] font-bold">MR</span>
                  </div>
                  <div>
                    <div className="font-bold text-[#053d7b]">Mike Rodriguez</div>
                    <div className="text-gray-600">Project Manager, Metro Construction</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white shadow-lg hover:shadow-xl transition-shadow hover:border-[#fdbd28]">
              <CardContent className="pt-8 space-y-6">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-[#fdbd28] fill-current" />
                  ))}
                </div>
                <p className="text-gray-700 text-base leading-relaxed">
                  "The collaboration features have transformed how our team works together. 
                  Everyone stays in sync, and we resolve issues faster than ever."
                </p>
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-[#053d7b]/10 rounded-full flex items-center justify-center">
                    <span className="text-[#053d7b] font-bold">AL</span>
                  </div>
                  <div>
                    <div className="font-bold text-[#053d7b]">Amanda Lee</div>
                    <div className="text-gray-600">Design Director, Skyline Architects</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing - Light background */}
      <section id="pricing" className="py-24 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-20 space-y-6">
            <h2 className="text-4xl md:text-5xl font-bold text-[#053d7b] tracking-tight">
              Simple Pricing
            </h2>
            <p className="text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
              Choose the plan that fits your team and project needs
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-gray-200 bg-white shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader className="text-center pb-8 space-y-4">
                <CardTitle className="text-2xl font-bold text-[#053d7b]">Starter</CardTitle>
                <div>
                  <span className="text-5xl font-bold text-[#053d7b]">$49</span>
                  <span className="text-gray-600 text-lg">/month</span>
                </div>
                <CardDescription className="text-gray-700">Perfect for small teams</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                <ul className="space-y-4">
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Up to 50 plans/month</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Basic AI analysis</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Email support</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">5 team members</span>
                  </li>
                </ul>
                <Button 
                  className="w-full bg-[#053d7b] hover:bg-[#042f5e] text-white py-3 font-semibold"
                  onClick={handleStartTrial}
                >
                  Start Free Trial
                </Button>
              </CardContent>
            </Card>

            <Card className="border-[#fdbd28] ring-2 ring-[#fdbd28] relative bg-white shadow-xl">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-[#fdbd28] text-white px-4 py-2 font-semibold">Most Popular</Badge>
              </div>
              <CardHeader className="text-center pb-8 space-y-4">
                <CardTitle className="text-2xl font-bold text-[#053d7b]">Professional</CardTitle>
                <div>
                  <span className="text-5xl font-bold text-[#053d7b]">$149</span>
                  <span className="text-gray-600 text-lg">/month</span>
                </div>
                <CardDescription className="text-gray-700">For growing businesses</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                <ul className="space-y-4">
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Up to 200 plans/month</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Advanced AI analysis</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Priority support</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">20 team members</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Material estimation</span>
                  </li>
                </ul>
                <Button 
                  className="w-full bg-[#fdbd28] hover:bg-[#d9a100] py-3 font-semibold text-white"
                  onClick={handleStartTrial}
                >
                  Start Free Trial
                </Button>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader className="text-center pb-8 space-y-4">
                <CardTitle className="text-2xl font-bold text-[#053d7b]">Enterprise</CardTitle>
                <div>
                  <span className="text-5xl font-bold text-[#053d7b]">Custom</span>
                </div>
                <CardDescription className="text-gray-700">For large organizations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                <ul className="space-y-4">
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Unlimited plans</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Custom AI models</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">24/7 phone support</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">Unlimited team members</span>
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-6 w-6 text-[#fdbd28] mr-4 flex-shrink-0" />
                    <span className="text-gray-700">On-premise deployment</span>
                  </li>
                </ul>
                <Button variant="outline" className="w-full border-[#053d7b] text-[#053d7b] hover:bg-gray-50 py-3 font-semibold">
                  Contact Sales
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section - Irresistible final push */}
      <section className="py-32 bg-gradient-to-br from-[#053d7b] via-[#074a8f] to-[#0a5aa3] relative overflow-hidden">
        {/* Dynamic background effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-br from-[#fdbd28]/30 to-[#f59e0b]/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-gradient-to-tr from-white/20 to-blue-200/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-br from-[#fdbd28]/10 to-transparent rounded-full blur-3xl animate-pulse delay-500"></div>
        </div>
        
        <div className="max-w-5xl mx-auto text-center px-6 lg:px-8 space-y-12 relative z-10">
          {/* Urgency badge */}
          <div className="inline-block animate-bounce">
            <Badge className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 text-base font-bold rounded-full shadow-2xl border-2 border-red-400">
              🔥 Limited Time: 50% OFF First 3 Months!
            </Badge>
          </div>
          
          <div className="space-y-8">
            <h2 className="text-5xl md:text-7xl font-extrabold text-white leading-[0.9] tracking-tight">
              Don't Let Competitors
              <br />
              <span className="bg-gradient-to-r from-[#fdbd28] via-[#f59e0b] to-[#fdbd28] bg-clip-text text-transparent">Leave You Behind</span>
            </h2>
            
            <p className="text-2xl md:text-3xl text-white/95 max-w-4xl mx-auto leading-relaxed font-semibold">
              <span className="text-[#fdbd28]">500+ firms</span> are already saving 
              <span className="text-[#fdbd28]">$50K+ annually</span> with PlanMate AI.
              <br />Join them before your competitors do.
            </p>
          </div>
          
          {/* Enhanced CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8">
            <Button 
              size="lg" 
              className="group bg-gradient-to-r from-[#fdbd28] via-[#f59e0b] to-[#fdbd28] hover:from-[#f59e0b] hover:via-[#fdbd28] hover:to-[#f59e0b] text-white px-12 py-6 text-2xl font-bold shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 hover:-translate-y-2 rounded-2xl border-2 border-white/20 animate-pulse hover:animate-none"
              onClick={handleStartTrial}
            >
              🚀 {user ? 'Access Your Dashboard' : 'Claim Your 50% Discount'}
              <ArrowRight className="ml-4 h-7 w-7 group-hover:translate-x-2 transition-transform" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="group border-3 border-white text-white hover:bg-white hover:text-[#053d7b] px-12 py-6 text-xl font-bold backdrop-blur-sm rounded-2xl transition-all duration-300 transform hover:scale-105"
              onClick={handleDemo}
            >
              <Play className="mr-4 h-6 w-6 group-hover:scale-125 transition-transform" />
              Watch 2-Min Demo
            </Button>
          </div>
          
          {/* Trust and urgency indicators */}
          <div className="space-y-6 pt-8">
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-8">
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm rounded-full px-6 py-3 border border-white/20">
                <CheckCircle className="h-5 w-5 text-green-400" />
                <span className="text-white font-semibold">✅ No Credit Card Required</span>
              </div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm rounded-full px-6 py-3 border border-white/20">
                <CheckCircle className="h-5 w-5 text-green-400" />
                <span className="text-white font-semibold">⚡ 2-Minute Setup</span>
              </div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm rounded-full px-6 py-3 border border-white/20">
                <CheckCircle className="h-5 w-5 text-green-400" />
                <span className="text-white font-semibold">🎁 14-Day Free Trial</span>
              </div>
            </div>
            
            <p className="text-white/90 font-bold text-lg">
              ⏰ <span className="text-[#fdbd28]">47 firms</span> signed up in the last 24 hours!
            </p>
          </div>
        </div>
      </section>

      {/* Footer - Dark blue */}
      <footer className="bg-[#031f42] text-white py-16">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12">
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 flex items-center justify-center bg-[#053d7b] rounded-xl shadow-lg border border-[#074a8f] hover:bg-[#042f5e] hover:shadow-xl transition-all duration-200">
                  <img 
                    src="/logo.png" 
                    alt="PlanMate AI Logo" 
                    className="w-8 h-8 object-contain rounded-lg"
                  />
                </div>
                <span className="text-2xl font-bold">
                  <span>Plan</span><span className="ml-1">Mate</span><span className="ml-1 text-[#fdbd28]">AI</span>
                </span>
              </div>
              <p className="text-white/80 leading-relaxed">
                AI-powered construction planning that saves time and money.
              </p>
            </div>
            <div>
              <h3 className="font-bold mb-6 text-lg">Product</h3>
              <ul className="space-y-3 text-white/80">
                <li><a href="#features" className="hover:text-[#fdbd28] transition-colors">Features</a></li>
                <li><a href="#pricing" className="hover:text-[#fdbd28] transition-colors">Pricing</a></li>
                <li><button onClick={handleDemo} className="hover:text-[#fdbd28] transition-colors">Demo</button></li>
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">API</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-6 text-lg">Company</h3>
              <ul className="space-y-3 text-white/80">
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">About</a></li>
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-6 text-lg">Support</h3>
              <ul className="space-y-3 text-white/80">
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-[#fdbd28] transition-colors">Security</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/20 mt-12 pt-8 text-center text-white/80">
            <p>&copy; 2024 PlanMate AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;