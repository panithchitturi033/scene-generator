import React, { useState } from 'react';
import { productAnalysisAgent, creativeBriefAgent } from './services/aiService';
import { imageGenerationAgent } from './services/imageService';
import { WorkflowState } from './types';

export default function App() {
  const [workflow, setWorkflow] = useState<WorkflowState>({
    step: 'idle',
    productImage: null,
    analysisResult: null,
    creativeBrief: null,
    finalImage: null,
    errorMessage: null,
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setWorkflow({
        step: 'idle',
        productImage: file,
        analysisResult: null,
        creativeBrief: null,
        finalImage: null,
        errorMessage: null,
      });
    }
  };
  
  const handleStartWorkflow = async () => {
    if (!workflow.productImage) return;

    setWorkflow(prev => ({ ...prev, step: 'analyzing', errorMessage: null }));
    
    try {
      // Step 1: Product Analysis Agent
      const analysisResult = await productAnalysisAgent(workflow.productImage);
      setWorkflow(prev => ({ ...prev, step: 'briefing', analysisResult }));

      // Step 2: Creative Brief Agent
      const creativeBrief = await creativeBriefAgent(analysisResult);
      setWorkflow(prev => ({ ...prev, step: 'generating', creativeBrief }));
      
      // Step 3: Image Generation Agent
      const finalImage = await imageGenerationAgent(creativeBrief);
      setWorkflow(prev => ({ ...prev, step: 'complete', finalImage }));

    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "An unknown error occurred.";
      setWorkflow(prev => ({ ...prev, step: 'error', errorMessage: message }));
    }
  };

  const handleReset = () => {
    setWorkflow({
        step: 'idle',
        productImage: null,
        analysisResult: null,
        creativeBrief: null,
        finalImage: null,
        errorMessage: null,
    });
    // Also reset the file input visually
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) {
        fileInput.value = '';
    }
  }

  const isProcessing = ['analyzing', 'briefing', 'generating'].includes(workflow.step);

  return (
    <div className="min-h-screen font-sans p-4 sm:p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-10">
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-800">Automated E-commerce Scene Generator</h1>
            <p className="text-gray-600 mt-3 max-w-2xl mx-auto">A multi-agent system to turn basic product photos into stunning, AI-generated lifestyle scenes.</p>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left Column: Input & Controls */}
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                <h2 className="text-xl font-semibold text-gray-700 mb-4">1. Upload Product Image</h2>
                <input 
                    type="file" 
                    id="file-upload"
                    accept="image/*" 
                    onChange={handleFileChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100 disabled:opacity-50"
                    disabled={isProcessing}
                />
                {workflow.productImage && (
                    <div className="mt-4 border rounded-md p-2 bg-gray-50">
                        <img src={URL.createObjectURL(workflow.productImage)} alt="Product Preview" className="w-full h-auto rounded-md object-cover max-h-60" />
                    </div>
                )}
                <button
                    onClick={handleStartWorkflow}
                    disabled={isProcessing || !workflow.productImage}
                    className="mt-6 w-full bg-violet-600 hover:bg-violet-700 disabled:bg-gray-400 text-white font-bold py-3 px-4 rounded-lg transition-colors text-lg"
                >
                    {isProcessing ? `Running (${workflow.step})...` : 'Generate Scene'}
                </button>
            </div>
            
            {/* Right Column: Workflow Log & Output */}
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm space-y-4">
                 <h2 className="text-xl font-semibold text-gray-700">2. Agent Workflow Log</h2>
                 
                 {/* Step 1: Analysis */}
                 <div className={`p-3 rounded-md transition-all ${workflow.analysisResult ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <p className="font-semibold text-gray-600">Agent 1: Product Analysis</p>
                    {workflow.analysisResult ? (
                        <p className="text-sm text-gray-800 mt-1">✓ Analysis Complete: <span className="font-mono bg-gray-200 px-1 rounded">{workflow.analysisResult.item} ({workflow.analysisResult.category})</span></p>
                    ) : <p className="text-sm text-gray-400">{workflow.step === 'analyzing' ? 'Running...' : 'Pending...'}</p>}
                 </div>

                 {/* Step 2: Briefing */}
                 <div className={`p-3 rounded-md transition-all ${workflow.creativeBrief ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <p className="font-semibold text-gray-600">Agent 2: Creative Brief</p>
                     {workflow.creativeBrief ? (
                        <p className="text-sm text-gray-800 mt-1">✓ Prompt Engineered Successfully.</p>
                    ) : <p className="text-sm text-gray-400">{workflow.step === 'briefing' ? 'Running...' : 'Pending...'}</p>}
                 </div>

                 {/* Step 3: Generation */}
                 <div className={`p-3 rounded-md transition-all ${workflow.finalImage ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <p className="font-semibold text-gray-600">Agent 3: Image Generation</p>
                     {workflow.finalImage ? (
                        <p className="text-sm text-gray-800 mt-1">✓ Lifestyle Scene Generated!</p>
                    ) : <p className="text-sm text-gray-400">{workflow.step === 'generating' ? 'Running...' : 'Pending...'}</p>}
                 </div>
                 
                 {workflow.step === 'error' && (
                    <div className="p-3 bg-red-100 text-red-700 rounded-md">
                        <p className="font-bold">Workflow Error</p>
                        <p className="text-sm">{workflow.errorMessage}</p>
                    </div>
                 )}
            </div>
        </div>

        {/* Final Output Section */}
        {workflow.step === 'complete' && workflow.finalImage && (
            <div className="mt-8 bg-white p-6 rounded-lg border border-gray-200 shadow-sm w-full">
                <h2 className="text-2xl font-bold text-gray-800 text-center">3. Final E-commerce Image</h2>
                <div className="mt-4 p-2 bg-gray-100 rounded-md">
                    <img src={workflow.finalImage.imageUrl} alt="Generated Lifestyle Scene" className="w-full h-auto rounded-md object-cover" />
                </div>
                <div className="mt-4">
                    <p className="text-sm font-semibold text-gray-600">Prompt Used:</p>
                    <p className="text-sm text-gray-500 bg-gray-100 p-3 rounded-md mt-1 font-mono break-words">{workflow.finalImage.promptUsed}</p>
                </div>
            </div>
        )}
        
        { (workflow.step === 'complete' || workflow.step === 'error') && (
             <div className="mt-8 text-center">
                 <button onClick={handleReset} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-lg transition-colors">
                    Start Over
                </button>
            </div>
        )}

      </div>
    </div>
  );
}