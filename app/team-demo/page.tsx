"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, Users, UserPlus, Mail } from 'lucide-react';

export default function TeamDemoPage() {
  const [copiedLink, setCopiedLink] = useState(false);

  const demoInvitationLink = "https://yourapp.com/join-team?brand=demo-brand-id&role=member&email=newuser@example.com";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(demoInvitationLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Team Collaboration System
          </h1>
          <p className="text-xl text-gray-600">
            Allow multiple users to be connected to the same brand with role-based access
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* How it Works */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                How It Works
              </CardTitle>
              <CardDescription>
                Simple team invitation system using the existing profiles table
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-semibold">
                    1
                  </div>
                  <div>
                    <h4 className="font-medium">Brand Owner Invites</h4>
                    <p className="text-sm text-gray-600">Brand owner sends invitation link to new team member</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-semibold">
                    2
                  </div>
                  <div>
                    <h4 className="font-medium">User Signs Up/In</h4>
                    <p className="text-sm text-gray-600">New user creates account or signs in with existing account</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-semibold">
                    3
                  </div>
                  <div>
                    <h4 className="font-medium">Auto-Join Brand</h4>
                    <p className="text-sm text-gray-600">User is automatically connected to the brand with assigned role</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Features */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Key Features
              </CardTitle>
              <CardDescription>
                What makes this team system powerful
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <h4 className="font-medium">Role-Based Access</h4>
                  <p className="text-sm text-gray-600">Owner, Admin, and Member roles with different permissions</p>
                </div>
                
                <div>
                  <h4 className="font-medium">Simple Database Structure</h4>
                  <p className="text-sm text-gray-600">Uses existing profiles table with brand_id and role fields</p>
                </div>
                
                <div>
                  <h4 className="font-medium">Instant Team Management</h4>
                  <p className="text-sm text-gray-600">Add/remove team members, view team list, manage roles</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Email Integration */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Resend Email Integration
              </CardTitle>
              <CardDescription>
                Professional email delivery with React templates powered by Resend
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                  <h4 className="font-medium text-green-900 mb-2">🚀 Upgraded to Resend!</h4>
                  <p className="text-green-800 text-sm">
                    The system now uses <strong>Resend</strong> with React email templates 
                    for better deliverability and professional-looking emails.
                  </p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">✨ Resend Benefits</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Superior email deliverability</li>
                      <li>• React-based email templates</li>
                      <li>• No SMTP configuration needed</li>
                      <li>• Professional developer API</li>
                      <li>• Built-in analytics</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">⚙️ Easy Setup</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Get Resend API key</li>
                      <li>• Add to environment variables</li>
                      <li>• Optional: verify custom domain</li>
                      <li>• Start sending emails!</li>
                    </ul>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border">
                  <h4 className="font-medium mb-2">🎨 Beautiful Email Template Features:</h4>
                  <div className="text-sm text-gray-700 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      <span>Responsive design that looks great on all devices</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span>Brand logo and color scheme integration</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                      <span>Role-specific information and permissions</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                      <span>Clear call-to-action button</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                      <span>Fallback text link for accessibility</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Roles */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Team Roles & Permissions</CardTitle>
              <CardDescription>
                Different access levels for team members
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="text-center">
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 mb-2">
                    Owner
                  </Badge>
                  <h4 className="font-medium">Brand Owner</h4>
                  <p className="text-sm text-gray-600">Full access to everything including team management and settings</p>
                </div>
                
                <div className="text-center">
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 mb-2">
                    Admin
                  </Badge>
                  <h4 className="font-medium">Administrator</h4>
                  <p className="text-sm text-gray-600">Can manage team members and access all features except settings</p>
                </div>
                
                <div className="text-center">
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 mb-2">
                    Member
                  </Badge>
                  <h4 className="font-medium">Team Member</h4>
                  <p className="text-sm text-gray-600">Can access most features but cannot manage team or settings</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Ready to Try It?</h2>
          <p className="text-gray-600 mb-6">
            Navigate to your dashboard and look for the "Team" section in the sidebar
          </p>
          <Button asChild>
            <a href="/dashboard">Go to Dashboard</a>
          </Button>
        </div>
      </div>
    </div>
  );
}