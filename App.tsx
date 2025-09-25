
import React, { useState, useCallback, useMemo } from 'react';
import { WorkflowStep, AgentStatus } from './types';
import { fileToBase64 } from './utils/fileUtils';
import { generateSceneDescriptions, enhancePrompt, generateLifestyleImage } from './services/geminiService';
import AgentStep from './components/AgentStep';
import Loader from './components/Loader';

const BrainstormIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.572L16.5 21.75l-.398-1.178a3.375 3.375 0 00-2.456-2.456L12.5 18l1.178-.398a3.375 3.375 0 002.456-2.456L16.5 14.25l.398 1.178a3.375 3.375 0 002.456 2.456L20.25 18l-1.178.398a3.375 3.375 0 00-2.456 2.456z" /></svg>;
const PromptIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>;
const CameraIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.776 48.776 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" /></svg>;

export default function App() {
    const [workflowStep, setWorkflowStep] = useState<WorkflowStep>(WorkflowStep.UPLOAD);
    const [productImage, setProductImage] = useState<{ url: string; base64: string; mimeType: string } | null>(null);
    const [scenes, setScenes] = useState<string[]>([]);
    const [selectedScene, setSelectedScene] = useState<string | null>(null);
    const [enhancedPrompt, setEnhancedPrompt] = useState<string>('');
    const [finalImage, setFinalImage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    
    const [agentStatuses, setAgentStatuses] = useState({
        sceneGenerator: AgentStatus.IDLE,
        promptEnhancer: AgentStatus.IDLE,
        imageGenerator: AgentStatus.IDLE,
    });

    const isProcessing = useMemo(() => Object.values(agentStatuses).some(s => s === AgentStatus.WORKING), [agentStatuses]);

    const handleReset = () => {
        setWorkflowStep(WorkflowStep.UPLOAD);
        setProductImage(null);
        setScenes([]);
        setSelectedScene(null);
        setEnhancedPrompt('');
        setFinalImage(null);
        setError(null);
        setAgentStatuses({
            sceneGenerator: AgentStatus.IDLE,
            promptEnhancer: AgentStatus.IDLE,
            imageGenerator: AgentStatus.IDLE,
        });
    };

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            handleReset();
            const file = e.target.files[0];
            const { base64, mimeType } = await fileToBase64(file);
            setProductImage({ url: URL.createObjectURL(file), base64, mimeType });
        }
    };

    const handleGenerateScenes = useCallback(async () => {
        if (!productImage) return;
        setError(null);
        setAgentStatuses(prev => ({ ...prev, sceneGenerator: AgentStatus.WORKING }));
        setWorkflowStep(WorkflowStep.GENERATING_SCENES);
        try {
            const result = await generateSceneDescriptions(productImage.base64, productImage.mimeType);
            setScenes(result);
            setAgentStatuses(prev => ({ ...prev, sceneGenerator: AgentStatus.DONE }));
            setWorkflowStep(WorkflowStep.SCENE_SELECTION);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setAgentStatuses(prev => ({ ...prev, sceneGenerator: AgentStatus.ERROR }));
        }
    }, [productImage]);

    const handleEnhancePrompt = useCallback(async () => {
        if (!productImage || !selectedScene) return;
        setError(null);
        setAgentStatuses(prev => ({ ...prev, promptEnhancer: AgentStatus.WORKING }));
        setWorkflowStep(WorkflowStep.GENERATING_PROMPT);
        try {
            const result = await enhancePrompt(productImage.base64, productImage.mimeType, selectedScene);
            setEnhancedPrompt(result);
            setAgentStatuses(prev => ({ ...prev, promptEnhancer: AgentStatus.DONE }));
            setWorkflowStep(WorkflowStep.PROMPT_READY);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setAgentStatuses(prev => ({ ...prev, promptEnhancer: AgentStatus.ERROR }));
        }
    }, [productImage, selectedScene]);

    const handleGenerateImage = useCallback(async () => {
        if (!enhancedPrompt) return;
        setError(null);
        setAgentStatuses(prev => ({ ...prev, imageGenerator: AgentStatus.WORKING }));
        setWorkflowStep(WorkflowStep.GENERATING_IMAGE);
        try {
            const result = await generateLifestyleImage(enhancedPrompt);
            setFinalImage(result);
            setAgentStatuses(prev => ({ ...prev, imageGenerator: AgentStatus.DONE }));
            setWorkflowStep(WorkflowStep.COMPLETE);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setAgentStatuses(prev => ({ ...prev, imageGenerator: AgentStatus.ERROR }));
        }
    }, [enhancedPrompt]);


    return (
        <div className="min-h-screen bg-slate-900 font-sans text-slate-300">
            <main className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
                <header className="text-center mb-10">
                    <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-500">
                        AI Agentic Image Studio
                    </h1>
                    <p className="mt-4 text-lg text-slate-400">
                        Transform your product photos into stunning lifestyle images with our AI agent workflow.
                    </p>
                </header>

                <div className="space-y-8">
                    {/* Agent 1: Scene Generation */}
                    <AgentStep icon={<BrainstormIcon />} title="Agent 1: Scene Idea Generation" status={agentStatuses.sceneGenerator}>
                        {!productImage && (
                            <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-600 rounded-lg">
                                <p className="mb-4 text-slate-400">Start by uploading a product image.</p>
                                <input type="file" id="file-upload" className="hidden" accept="image/*" onChange={handleImageChange} disabled={isProcessing} />
                                <label htmlFor="file-upload" className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                    Upload Image
                                </label>
                            </div>
                        )}
                        {productImage && (
                            <div className="flex flex-col md:flex-row gap-6">
                                <div className="flex-shrink-0">
                                    <img src={productImage.url} alt="Product" className="w-48 h-48 object-cover rounded-lg shadow-md" />
                                </div>
                                <div className="flex-grow">
                                    {workflowStep < WorkflowStep.GENERATING_SCENES && (
                                        <button onClick={handleGenerateScenes} disabled={isProcessing} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                                            {isProcessing ? <><Loader /> Generating...</> : 'Analyze & Generate Scenes'}
                                        </button>
                                    )}

                                    {workflowStep >= WorkflowStep.GENERATING_SCENES && scenes.length === 0 && agentStatuses.sceneGenerator === AgentStatus.WORKING && <p className="text-center text-slate-400">Agent 1 is brainstorming creative scenes...</p>}
                                    
                                    {scenes.length > 0 && (
                                        <div className="space-y-3">
                                            <p className="font-semibold text-slate-200">Select a scene:</p>
                                            {scenes.map((scene, index) => (
                                                <button key={index} onClick={() => setSelectedScene(scene)} disabled={isProcessing || workflowStep >= WorkflowStep.GENERATING_PROMPT} className={`w-full text-left p-3 rounded-md transition-all duration-200 border-2 ${selectedScene === scene ? 'bg-indigo-500/30 border-indigo-500' : 'bg-slate-700/50 border-transparent hover:border-indigo-500'} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                                    {scene}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </AgentStep>

                    {/* Agent 2: Prompt Enhancement */}
                    <AgentStep icon={<PromptIcon />} title="Agent 2: Prompt Enhancement" status={agentStatuses.promptEnhancer}>
                         {workflowStep < WorkflowStep.SCENE_SELECTION || !selectedScene ? (
                             <p className="text-slate-500">Select a scene above to activate this agent.</p>
                         ) : (
                             <>
                                {workflowStep < WorkflowStep.GENERATING_PROMPT && (
                                    <button onClick={handleEnhancePrompt} disabled={isProcessing} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                                        {isProcessing ? <><Loader /> Enhancing...</> : 'Create Image Generation Prompt'}
                                    </button>
                                )}
                                {agentStatuses.promptEnhancer === AgentStatus.WORKING && <p className="text-center text-slate-400">Agent 2 is crafting the perfect prompt...</p>}
                                {enhancedPrompt && (
                                    <div className="space-y-2">
                                        <p className="font-semibold text-slate-200">Enhanced Prompt:</p>
                                        <p className="text-sm bg-slate-900/70 p-4 rounded-md border border-slate-700">{enhancedPrompt}</p>
                                    </div>
                                )}
                             </>
                         )}
                    </AgentStep>
                    
                    {/* Agent 3: Image Generation */}
                    <AgentStep icon={<CameraIcon />} title="Agent 3: Image Generation" status={agentStatuses.imageGenerator}>
                        {workflowStep < WorkflowStep.PROMPT_READY ? (
                            <p className="text-slate-500">Generate an enhanced prompt to activate this agent.</p>
                        ) : (
                             <>
                                {workflowStep < WorkflowStep.GENERATING_IMAGE && (
                                    <button onClick={handleGenerateImage} disabled={isProcessing} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                                         {isProcessing ? <><Loader /> Generating...</> : 'Generate Lifestyle Image'}
                                    </button>
                                )}
                                {agentStatuses.imageGenerator === AgentStatus.WORKING && <p className="text-center text-slate-400">Agent 3 is generating your image... This may take a moment.</p>}
                                {finalImage && (
                                    <div className="text-center">
                                         <p className="font-semibold text-slate-200 mb-4">Generated Image:</p>
                                         <img src={finalImage} alt="Generated lifestyle" className="w-full max-w-md mx-auto object-cover rounded-lg shadow-lg border-2 border-slate-600" />
                                    </div>
                                )}
                             </>
                        )}
                    </AgentStep>
                </div>

                {error && (
                    <div className="mt-8 p-4 bg-red-500/20 border border-red-500 text-red-300 rounded-lg text-center">
                        <p><strong>An error occurred:</strong> {error}</p>
                    </div>
                )}
                
                {workflowStep === WorkflowStep.COMPLETE && (
                    <div className="mt-8 text-center">
                         <button onClick={handleReset} className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-6 rounded-lg transition-colors">
                            Start Over
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}
