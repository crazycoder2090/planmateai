import { useState } from "react";
import { Plus, FolderOpen, Loader2, Trash2, Edit3, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProject } from "@/contexts/ProjectContext";
import { formatDate } from "@/utils/apiHelpers";

interface ProjectSelectorProps {
  onClose?: () => void;
}

export const ProjectSelector = ({ onClose }: ProjectSelectorProps) => {
  const { 
    projects, 
    currentProject, 
    createProject, 
    selectProject, 
    deleteProject,
    isLoading 
  } = useProject();
  
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setCreating(true);
    try {
      const project = await createProject({
        name: newProjectName.trim(),
        description: newProjectDescription.trim() || undefined
      });
      
      if (project) {
        // Select the newly created project
        await selectProject(project.id);
        setNewProjectName('');
        setNewProjectDescription('');
        setShowCreateForm(false);
        onClose?.();
      }
    } catch (error) {
      console.error('Failed to create project:', error);
    } finally {
      setCreating(false);
    }
  };

  const handleSelectProject = async (projectId: string) => {
    await selectProject(projectId);
    onClose?.();
  };

  const handleDeleteProject = async (projectId: string, projectName: string) => {
    if (window.confirm(`Are you sure you want to delete "${projectName}"? This action cannot be undone.`)) {
      await deleteProject(projectId);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-800">Select Project</h2>
        <Button
          onClick={() => setShowCreateForm(true)}
          className="bg-[#053d7b] hover:bg-[#042f5e]"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Create Project Form */}
      {showCreateForm && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-slate-800 mb-4">Create New Project</h3>
          <form onSubmit={handleCreateProject} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Project Name *
              </label>
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#053d7b]"
                placeholder="e.g., Smith Residence, Office Building A"
                required
                disabled={creating}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Description
              </label>
              <textarea
                value={newProjectDescription}
                onChange={(e) => setNewProjectDescription(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#053d7b] resize-none"
                placeholder="Optional project description..."
                disabled={creating}
              />
            </div>
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={!newProjectName.trim() || creating}
                className="flex-1"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Project'
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewProjectName('');
                  setNewProjectDescription('');
                }}
                disabled={creating}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Projects List */}
      {isLoading ? (
        <div className="text-center py-8">
          <Loader2 className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading projects...</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <FolderOpen className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-lg font-semibold mb-2">No Projects Yet</h3>
          <p className="text-sm mb-4">Create your first project to get started with PlanMate AI</p>
          <Button
            onClick={() => setShowCreateForm(true)}
            className="bg-[#053d7b] hover:bg-[#042f5e]"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create First Project
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all hover:shadow-md ${
                currentProject?.id === project.id
                  ? 'border-[#053d7b] bg-[#053d7b]/10'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
              onClick={() => handleSelectProject(project.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-1">
                    {project.name}
                    {currentProject?.id === project.id && (
                      <span className="ml-2 text-xs bg-[#053d7b] text-white px-2 py-1 rounded-full">
                        Current
                      </span>
                    )}
                  </h3>
                  {project.description && (
                    <p className="text-sm text-slate-600 mb-2">{project.description}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(project.updated_at)}
                    </div>
                    <span>{project.plans.length} plan{project.plans.length !== 1 ? 's' : ''}</span>
                    <span>{project.materials.length} material{project.materials.length !== 1 ? 's' : ''}</span>
                    <span>${(project.totalCost || 0).toFixed(2)}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1 ml-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      // TODO: Implement edit project
                      console.log('Edit project:', project.id);
                    }}
                  >
                    <Edit3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteProject(project.id, project.name);
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
