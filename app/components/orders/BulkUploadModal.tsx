'use client'

import React, { useState, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Alert, AlertDescription } from '@/app/components/ui/alert';
import { Progress } from '@/app/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Upload, FileText, AlertCircle, CheckCircle, X, Download, Palette, BookOpen, Sparkles, FileSpreadsheet } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { validateCSVFile, parseCSV, downloadCSVTemplate, generateExcelTemplate, OrderCSVRow, CSV_FIELD_GROUPS } from '@/lib/csv-template';
import { supabase } from '@/integrations/supabase/client';

interface BulkUploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrdersCreated: () => void;
  brandId: string;
}

enum UploadStep {
  UPLOAD = 'upload',
  PREVIEW = 'preview',
  PROCESSING = 'processing',
  COMPLETE = 'complete'
}

export function BulkUploadModal({ open, onOpenChange, onOrdersCreated, brandId }: BulkUploadModalProps) {
  const [currentStep, setCurrentStep] = useState<UploadStep>(UploadStep.UPLOAD);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedOrders, setParsedOrders] = useState<OrderCSVRow[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [processedCount, setProcessedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();

  const resetModal = useCallback(() => {
    setCurrentStep(UploadStep.UPLOAD);
    setCsvFile(null);
    setParsedOrders([]);
    setUploadProgress(0);
    setError(null);
    setValidationErrors([]);
    setProcessedCount(0);
    setTotalCount(0);
  }, []);

  const handleFileSelect = async (file: File) => {
    try {
      setError(null);
      setCsvFile(file);
      
      const content = await validateCSVFile(file);
      const orders = parseCSV(content);
      
      setParsedOrders(orders);
      setTotalCount(orders.length);
      setCurrentStep(UploadStep.PREVIEW);
      
      toast({
        title: "Success",
        description: `Successfully parsed ${orders.length} orders from CSV`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV file');
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : 'Failed to parse CSV file',
        variant: "destructive",
      });
    }
  };

  const handleDownloadExcelTemplate = () => {
    try {
      const excelContent = generateExcelTemplate();
      const blob = new Blob([excelContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        const timestamp = new Date().toISOString().split('T')[0];
        link.setAttribute('href', url);
        link.setAttribute('download', `excel-orders-template-${timestamp}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 100);
      }
      
      toast({
        title: "Excel Template Downloaded! 📊",
        description: "Enhanced template with color coding suggestions for Excel",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download Excel template",
        variant: "destructive",
      });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'text/csv') {
      handleFileSelect(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleSubmitOrders = async () => {
    if (!brandId) {
      setError('Brand ID is required to create orders');
      return;
    }

    setCurrentStep(UploadStep.PROCESSING);
    setError(null);
    const errors: string[] = [];
    let successCount = 0;

    try {
      // Process orders in batches to avoid overwhelming the database
      const batchSize = 10;
      const totalBatches = Math.ceil(parsedOrders.length / batchSize);

      for (let i = 0; i < totalBatches; i++) {
        const start = i * batchSize;
        const end = Math.min(start + batchSize, parsedOrders.length);
        const batch = parsedOrders.slice(start, end);

        const orderPromises = batch.map(async (orderData, index) => {
          try {
            const orderToInsert = {
              product_name: orderData.product_name,
              category: orderData.category,
              customer_name: orderData.customer_name,
              customer_email: orderData.customer_email,
              phone_number: orderData.phone_number,
              address: orderData.address,
              quantity: orderData.quantity,
              payment_method: orderData.payment_method,
              amount: orderData.amount,
              product_sku: orderData.product_sku,
              original_amount: orderData.original_amount || orderData.amount,
              coupon_code: orderData.coupon_code || null,
              size: orderData.size || null,
              color: orderData.color || null,
              notes: orderData.notes || null,
              brand_id: brandId,
              order_status: 'pending',
              payment_status: 'pending'
            };

            const { data, error } = await supabase
              .from('orders')
              .insert([orderToInsert])
              .select()
              .single();

            if (error) {
              throw new Error(`Row ${start + index + 1}: ${error.message}`);
            }

            return data;
          } catch (err) {
            const errorMessage = err instanceof Error ? err.message : `Row ${start + index + 1}: Unknown error`;
            errors.push(errorMessage);
            throw err;
          }
        });

        // Wait for batch to complete
        const batchResults = await Promise.allSettled(orderPromises);
        
        // Count successful insertions
        const batchSuccessCount = batchResults.filter(result => result.status === 'fulfilled').length;
        successCount += batchSuccessCount;
        
        // Update progress
        const progress = Math.round(((i + 1) / totalBatches) * 100);
        setUploadProgress(progress);
        setProcessedCount(start + batch.length);

        // Small delay between batches to avoid rate limiting
        if (i < totalBatches - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      setValidationErrors(errors);
      setCurrentStep(UploadStep.COMPLETE);

      if (successCount > 0) {
        onOrdersCreated();
        toast({
          title: "Success",
          description: `Successfully created ${successCount} orders${errors.length > 0 ? ` with ${errors.length} errors` : ''}`,
        });
      }

      if (errors.length > 0) {
        toast({
          title: "Partial Success",
          description: `${successCount} orders created, ${errors.length} failed. Check details below.`,
          variant: "destructive",
        });
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process orders');
      setCurrentStep(UploadStep.PREVIEW);
    }
  };

  const renderUploadStep = () => (
    <div className="space-y-8">
      {/* Modern upload area */}
      <div className="text-center">
        <div
          className="relative border-2 border-dashed border-blue-300 rounded-xl p-12 hover:border-blue-400 transition-all duration-300 cursor-pointer bg-gradient-to-br from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100"
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <div className="flex flex-col items-center space-y-6">
            <div className="relative">
              <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center">
                <Upload className="w-10 h-10 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-gray-900">Upload Your Orders CSV</h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Drag and drop your CSV file here, or click to browse. 
                Support for files up to 5MB with thousands of orders!
              </p>
            </div>
            <div className="flex space-x-3">
              <Button className="bg-blue-600 hover:bg-blue-700">
                <FileText className="w-4 h-4 mr-2" />
                Choose File
              </Button>
            </div>
          </div>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileInput}
          className="hidden"
        />
      </div>

      {/* Enhanced template download section */}
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              📋 Need a Template?
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Download our enhanced templates with color coding and helpful instructions
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="outline" onClick={() => downloadCSVTemplate()} className="flex items-center">
              <Download className="w-4 h-4 mr-2" />
              <span>Basic CSV Template</span>
            </Button>
            <Button variant="outline" onClick={handleDownloadExcelTemplate} className="flex items-center bg-green-50 border-green-300 hover:bg-green-100">
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              <span>Excel Template</span>
              <Palette className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>

      {/* Field groups preview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(CSV_FIELD_GROUPS).map(([key, group]) => (
          <Card key={key} className="relative overflow-hidden">
            <div 
              className="absolute top-0 left-0 right-0 h-1" 
              style={{ backgroundColor: group.color }}
            />
            <CardContent className="p-4">
              <h4 className="font-medium text-sm text-gray-900 mb-2">
                {group.title}
              </h4>
              <div className="space-y-1">
                {group.fields.slice(0, 3).map(field => (
                  <div key={field} className="text-xs text-gray-500 flex items-center">
                    <div className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: group.color, opacity: 0.6 }} />
                    {field.replace(/_/g, ' ')}
                  </div>
                ))}
                {group.fields.length > 3 && (
                  <div className="text-xs text-gray-400">
                    +{group.fields.length - 3} more...
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Instructions */}
      <Alert className="bg-blue-50 border-blue-200">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>💡 Pro Tip:</strong> Use Excel or Google Sheets for the best editing experience. 
          Apply colors to column groups as suggested in our templates for better organization!
        </AlertDescription>
      </Alert>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );

  const renderPreviewStep = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium flex items-center">
            <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
            Preview Orders
          </h3>
          <p className="text-sm text-gray-500">
            {parsedOrders.length} orders ready to be created • File: {csvFile?.name}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            ✅ Validation Passed
          </Badge>
          <Badge variant="outline">{parsedOrders.length} Orders</Badge>
        </div>
      </div>

      {/* Enhanced preview table with color coding */}
      <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
        <div className="max-h-96 overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-gray-50">
              <TableRow>
                <TableHead className="bg-blue-50 border-r border-blue-200">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                    Product Info
                  </div>
                </TableHead>
                <TableHead className="bg-green-50 border-r border-green-200">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                    Customer
                  </div>
                </TableHead>
                <TableHead className="bg-green-50 border-r border-green-200">Email</TableHead>
                <TableHead className="bg-purple-50 border-r border-purple-200">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-purple-500 mr-2"></div>
                    Qty
                  </div>
                </TableHead>
                <TableHead className="bg-purple-50 border-r border-purple-200">Amount</TableHead>
                <TableHead className="bg-purple-50">Payment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {parsedOrders.slice(0, 10).map((order, index) => (
                <TableRow key={index} className="hover:bg-gray-50 transition-colors">
                  <TableCell className="bg-blue-50/30 border-r border-blue-100">
                    <div>
                      <p className="font-medium text-gray-900">{order.product_name}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="outline" className="text-xs">{order.product_sku}</Badge>
                        {order.size && <Badge variant="outline" className="text-xs">{order.size}</Badge>}
                        {order.color && <Badge variant="outline" className="text-xs">{order.color}</Badge>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="bg-green-50/30 border-r border-green-100">
                    <div>
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-xs text-gray-500">{order.phone_number}</p>
                    </div>
                  </TableCell>
                  <TableCell className="bg-green-50/30 border-r border-green-100">
                    <p className="text-sm">{order.customer_email}</p>
                  </TableCell>
                  <TableCell className="bg-purple-50/30 border-r border-purple-100">
                    <Badge variant="secondary">{order.quantity}</Badge>
                  </TableCell>
                  <TableCell className="bg-purple-50/30 border-r border-purple-100">
                    <div>
                      <p className="font-medium">৳{order.amount}</p>
                      {order.original_amount && order.original_amount !== order.amount && (
                        <p className="text-xs text-gray-500 line-through">৳{order.original_amount}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="bg-purple-50/30">
                    <Badge variant="outline" className={
                      order.payment_method === 'cash_on_delivery' ? 'bg-orange-100 text-orange-800' :
                      order.payment_method === 'bkash' ? 'bg-pink-100 text-pink-800' :
                      order.payment_method === 'nagad' ? 'bg-red-100 text-red-800' :
                      'bg-blue-100 text-blue-800'
                    }>
                      {order.payment_method.replace(/_/g, ' ')}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {parsedOrders.length > 10 && (
          <div className="bg-gray-50 p-4 text-center text-sm text-gray-600 border-t">
            <div className="flex items-center justify-center">
              <FileText className="w-4 h-4 mr-2" />
              Showing first 10 orders • {parsedOrders.length - 10} more orders will be processed
            </div>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center mr-3">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Orders</p>
                <p className="text-xl font-bold text-blue-900">{parsedOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center mr-3">
                <CheckCircle className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm text-green-600 font-medium">Total Value</p>
                <p className="text-xl font-bold text-green-900">
                  ৳{parsedOrders.reduce((sum, order) => sum + order.amount, 0).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center mr-3">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm text-purple-600 font-medium">Avg Order</p>
                <p className="text-xl font-bold text-purple-900">
                  ৳{Math.round(parsedOrders.reduce((sum, order) => sum + order.amount, 0) / parsedOrders.length).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between items-center pt-4 border-t">
        <Button variant="outline" onClick={() => setCurrentStep(UploadStep.UPLOAD)}>
          <X className="w-4 h-4 mr-2" />
          Back to Upload
        </Button>
        <Button onClick={handleSubmitOrders} className="bg-green-600 hover:bg-green-700">
          <CheckCircle className="w-4 h-4 mr-2" />
          Create {parsedOrders.length} Orders
        </Button>
      </div>
    </div>
  );

  const renderProcessingStep = () => (
    <div className="space-y-6 text-center">
      <div className="space-y-4">
        <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center">
          <Upload className="w-8 h-8 text-blue-600 animate-pulse" />
        </div>
        <div>
          <h3 className="text-lg font-medium">Processing Orders</h3>
          <p className="text-sm text-gray-500">
            Creating {processedCount} of {totalCount} orders...
          </p>
        </div>
      </div>
      
      <div className="space-y-2">
        <Progress value={uploadProgress} className="w-full" />
        <p className="text-sm text-gray-500">{uploadProgress}% complete</p>
      </div>
    </div>
  );

  const renderCompleteStep = () => (
    <div className="space-y-6 text-center">
      <div className="space-y-4">
        <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <div>
          <h3 className="text-lg font-medium">Upload Complete</h3>
          <p className="text-sm text-gray-500">
            {processedCount - validationErrors.length} orders created successfully
            {validationErrors.length > 0 && `, ${validationErrors.length} failed`}
          </p>
        </div>
      </div>

      {validationErrors.length > 0 && (
        <div className="text-left">
          <h4 className="font-medium text-red-600 mb-2">Errors:</h4>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {validationErrors.map((error, index) => (
              <Alert key={index} variant="destructive" className="text-sm">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ))}
          </div>
        </div>
      )}

      <Button onClick={() => handleOpenChange(false)} className="w-full">
        Done
      </Button>
    </div>
  );

  const getStepContent = () => {
    switch (currentStep) {
      case UploadStep.UPLOAD:
        return renderUploadStep();
      case UploadStep.PREVIEW:
        return renderPreviewStep();
      case UploadStep.PROCESSING:
        return renderProcessingStep();
      case UploadStep.COMPLETE:
        return renderCompleteStep();
      default:
        return renderUploadStep();
    }
  };

  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (!newOpen) {
      // Use setTimeout to batch the state updates and prevent infinite loops
      setTimeout(() => {
        resetModal();
      }, 0);
    }
    onOpenChange(newOpen);
  }, [onOpenChange, resetModal]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Bulk Upload Orders
          </DialogTitle>
          <DialogDescription>
            Upload multiple orders at once using a CSV file
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Progress Steps */}
          <div className="flex items-center justify-center space-x-4">
            {Object.values(UploadStep).map((step, index) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  Object.values(UploadStep).indexOf(currentStep) >= index
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  {index + 1}
                </div>
                {index < Object.values(UploadStep).length - 1 && (
                  <div className={`w-12 h-0.5 mx-2 ${
                    Object.values(UploadStep).indexOf(currentStep) > index
                      ? 'bg-blue-600'
                      : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>

          {getStepContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
}