import { useState, useCallback } from "react";
import { Upload, X, FileText, Image, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProject } from "@/contexts/ProjectContext";
import { useProjectNotifications } from "@/hooks/useProjectNotifications";
import { validatePlanFile, formatFileSize } from "@/utils/apiHelpers";
import { toast } from "sonner";

interface FileUploadProps {
  onClose: () => void;
}

interface UploadFile {
  id: string;
  file: File;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

export const FileUpload = ({ onClose }: FileUploadProps) => {
  const { currentProject, uploadPlans } = useProject();
  const { notifyFileUpload, notifyProcessingComplete } = useProjectNotifications();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      handleFiles(files);
    }
  }, []);

  const handleFiles = (files: File[]) => {
    if (!currentProject) {
      toast.error("No project selected");
      return;
    }

    // Validate files
    const uploadFilesWithValidation: UploadFile[] = files.map((file, index) => {
      const validation = validatePlanFile(file);
      return {
        file: file,
        id: `${Date.now()}-${index}`,
        status: validation.valid ? 'pending' : 'error',
        error: validation.error
      };
    });

    const validFiles = uploadFilesWithValidation.filter(f => f.status === 'pending');
    const invalidFiles = uploadFilesWithValidation.filter(f => f.status === 'error');

    if (invalidFiles.length > 0) {
      invalidFiles.forEach(file => {
        toast.error(`${file.file.name}: ${file.error}`);
      });
    }

    if (validFiles.length === 0) {
      toast.error("No valid files to upload");
      return;
    }

    setUploadFiles(uploadFilesWithValidation);
    
    if (validFiles.length > 0) {
      startUpload(validFiles);
    }
  };

  const startUpload = async (files: UploadFile[]) => {
    setUploading(true);
    setUploadProgress(0);

    try {
      // Update file statuses to uploading
      setUploadFiles(prev => prev.map(f => 
        files.find(uploadFile => uploadFile.id === f.id) 
          ? { ...f, status: 'uploading' }
          : f
      ));

      // Extract original File objects for upload
      const filesToUpload = files.map(f => f.file);

      // Upload files using ProjectContext method
      const uploadedPlans = await uploadPlans(filesToUpload);
      
      if (uploadedPlans.length > 0) {
        // Update file statuses to success
        setUploadFiles(prev => prev.map(f => 
          files.find(uploadFile => uploadFile.id === f.id) 
            ? { ...f, status: 'success' }
            : f
        ));

        // Send notifications for each uploaded file
        uploadedPlans.forEach((plan, index) => {
          const fileName = files[index]?.file.name || plan.name;
          notifyFileUpload(fileName, true);
          
          // Add processing complete notification after a delay (simulating processing)
          setTimeout(() => {
            notifyProcessingComplete(fileName, plan.detectedElements?.length || 0);
          }, 2000 + (index * 1000));
        });

        // Close modal after a brief delay to show success
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        throw new Error('Upload failed - no plans returned');
      }

    } catch (error) {
      console.error('Upload error:', error);
      
      // Update file statuses to error and send notifications
      setUploadFiles(prev => prev.map(f => {
        const isFailedFile = files.find(uploadFile => uploadFile.id === f.id);
        if (isFailedFile) {
          notifyFileUpload(isFailedFile.file.name, false, 'Upload failed. Please try again.');
          return { ...f, status: 'error', error: 'Upload failed' };
        }
        return f;
      }));
      
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const removeFile = (fileId: string) => {
    setUploadFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const retryUpload = () => {
    const failedFiles = uploadFiles.filter(f => f.status === 'error' && !f.error?.includes('Invalid'));
    if (failedFiles.length > 0) {
      startUpload(failedFiles);
    }
  };

  const hasValidFiles = uploadFiles.some(f => f.status !== 'error' || !f.error?.includes('Invalid'));
  const hasFailedFiles = uploadFiles.some(f => f.status === 'error' && !f.error?.includes('Invalid'));

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-blue-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#053d7b]">Upload Plans</h2>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={uploading}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        {!currentProject ? (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-[#053d7b] mb-2">No Project Selected</h3>
            <p className="text-slate-600">Please select or create a project before uploading plans.</p>
          </div>
        ) : (
          <>
            {uploadFiles.length === 0 ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
                  dragOver
                    ? 'border-[#053d7b] bg-gradient-to-br from-[#053d7b]/10 to-[#fdbd28]/10 shadow-lg'
                    : 'border-slate-300 hover:border-[#053d7b]/50 hover:bg-blue-50/30'
                }`}
              >
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-[#053d7b]/20 via-blue-100 to-[#fdbd28]/30 rounded-full flex items-center justify-center mx-auto shadow-lg">
                    <Upload className="w-8 h-8 text-[#053d7b]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#053d7b] mb-2">
                      Drop files here or click to browse
                    </h3>
                    <p className="text-slate-600 mb-4 leading-relaxed">
                      Support for <span className="font-semibold text-[#fdbd28]">PDF, JPEG, PNG, WebP</span> files up to 50MB each
                    </p>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={handleFileInput}
                      className="hidden"
                      id="file-upload"
                      disabled={uploading}
                    />
                    <label htmlFor="file-upload">
                      <Button asChild className="cursor-pointer bg-gradient-to-r from-[#053d7b] to-[#074a8f] hover:from-[#042f5e] hover:to-[#053d7b] shadow-lg hover:shadow-xl transition-all transform hover:scale-105">
                        <span>Choose Files</span>
                      </Button>
                    </label>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Upload Progress */}
                {uploading && (
                  <div className="bg-gradient-to-r from-[#053d7b]/10 to-[#fdbd28]/10 border border-[#053d7b]/20 rounded-lg p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <Loader2 className="w-5 h-5 text-[#053d7b] animate-spin" />
                      <div className="flex-1">
                        <div className="text-sm font-bold text-[#053d7b]">
                          Uploading files... {uploadProgress}%
                        </div>
                        <div className="w-full bg-gradient-to-r from-[#053d7b]/20 to-[#fdbd28]/20 rounded-full h-2 mt-2 shadow-inner">
                          <div 
                            className="bg-gradient-to-r from-[#053d7b] to-[#fdbd28] h-2 rounded-full transition-all duration-300 shadow-sm"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* File List */}
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  <ul className="space-y-3">
                    {uploadFiles.map(f => (
                      <li
                      key={f.id}
                      className="flex items-center justify-between p-3 border border-slate-200 rounded-lg hover:bg-blue-50/30 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {f.status === 'success' && <CheckCircle className="w-5 h-5 text-green-500" />}
                          {f.status === 'error' && <AlertCircle className="w-5 h-5 text-red-500" />}
                          {(f.status === 'pending' || f.status === 'uploading') && (
                            <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
                          )}
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-slate-800">{f.file.name}</span>
                            <span className="text-xs text-slate-500">{formatFileSize(f.file.size)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {f.status === 'error' && (
                            <span className="text-xs text-red-500">{f.error || 'Upload failed'}</span>
                          )}
                          {f.status === 'uploading' && (
                            <span className="text-xs text-[#053d7b]">Uploading...</span>
                          )}
                          {f.status === 'success' && (
                            <span className="text-xs text-green-500">Uploaded</span>
                          )}
                          {f.status === 'pending' && (
                            <span className="text-xs text-slate-500">Pending</span>
                          )}
                        </div>
                        {!uploading && f.status !== 'uploading' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(f.id)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  {hasFailedFiles && !uploading && (
                    <Button
                      onClick={retryUpload}
                      variant="outline"
                      className="flex-1"
                    >
                      Retry Failed
                    </Button>
                  )}
                  
                  {!uploading && hasValidFiles && uploadFiles.every(f => f.status !== 'pending') && (
                    <Button
                      onClick={() => setUploadFiles([])}
                      variant="outline"
                      className="flex-1"
                    >
                      Upload More
                    </Button>
                  )}
                  
                  <Button
                    onClick={onClose}
                    variant={uploading ? "outline" : "default"}
                    disabled={uploading}
                    className="flex-1"
                  >
                    {uploading ? 'Uploading...' : 'Done'}
                  </Button>
                </div>
              </div>
            )}

            {/* Help Text */}
            <div className="mt-6 flex items-center justify-center gap-8 text-sm text-slate-500 bg-gradient-to-r from-blue-50/50 to-orange-50/30 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                PDF Plans
              </div>
              <div className="flex items-center gap-2">
                <Image className="w-4 h-4" />
                JPG/PNG/WebP Images
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                AI Analysis Ready
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
