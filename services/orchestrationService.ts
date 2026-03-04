
import { geminiService } from "./geminiService";
import { loggerService } from "./loggerService";
import { notificationService } from "./notificationService";
import { TaskOrchestration, OrchestrationTask, ChatPersona, File } from "../types";

export const orchestrationService = {
  async createPlan(request: string, projectFiles: File[]): Promise<TaskOrchestration> {
    loggerService.info('Orchestrator', `Planning execution for: ${request}`);
    
    const prompt = `You are the OMEGA ORCHESTRATOR. Break down the following user request into a series of logical sub-tasks.
    Assign each task to the most suitable persona from this list: engineer, architect, hacker, root, designer, tester, devops, product, cfo, secretary, app_dev, legal, sales, hr.
    
    User Request: "${request}"
    
    Return a JSON object with this structure:
    {
      "tasks": [
        {
          "id": "task-1",
          "title": "Short title",
          "description": "Detailed description",
          "assignedPersona": "persona_name",
          "dependencies": []
        }
      ]
    }
    
    Ensure tasks are granular and dependencies are correctly mapped.`;

    try {
      const response = await geminiService.generateContent(prompt, 'architect');
      const planData = JSON.parse(response.replace(/```json|```/g, ''));
      
      const orchestration: TaskOrchestration = {
        id: Math.random().toString(36).substr(2, 9),
        originalRequest: request,
        tasks: planData.tasks.map((t: any) => ({
          ...t,
          status: 'pending'
        })),
        status: 'planning',
        timestamp: Date.now()
      };
      
      return orchestration;
    } catch (error) {
      loggerService.error('Orchestrator', 'Failed to generate plan');
      throw error;
    }
  },

  async executeTask(task: OrchestrationTask, projectFiles: File[], orchestration: TaskOrchestration): Promise<string> {
    loggerService.info('Orchestrator', `Executing task: ${task.title} by ${task.assignedPersona}`);
    
    const context = orchestration.tasks
      .filter(t => t.status === 'completed')
      .map(t => `PREVIOUS TASK [${t.title}]: ${t.result}`)
      .join('\n\n');

    const prompt = `TASK: ${task.title}
    DESCRIPTION: ${task.description}
    
    CONTEXT FROM PREVIOUS TASKS:
    ${context || 'No previous tasks.'}
    
    Execute this task and provide the final output. If it involves code, provide the code blocks.`;

    try {
      const result = await geminiService.generateContent(prompt, task.assignedPersona);
      notificationService.add('Orchestrator', `Task Completed: ${task.title}`, 'success');
      return result;
    } catch (error) {
      loggerService.error('Orchestrator', `Task Failed: ${task.title}`);
      throw error;
    }
  }
};
