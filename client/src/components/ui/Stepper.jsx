import React, { useState, Children } from 'react';
import { Check } from 'lucide-react';

export function Step({ children }) {
  return <div className="w-full shrink-0">{children}</div>;
}

export default function Stepper({
  children,
  initialStep = 1,
  onStepChange = () => {},
  onFinalStepCompleted = () => {},
  stepContainerClassName = '',
  contentClassName = '',
  footerClassName = '',
  backButtonProps = {},
  nextButtonProps = {},
  backButtonText = 'Back',
  nextButtonText = 'Continue',
  disableStepIndicators = false,
  canNavigateNext = () => true, // custom validation hook
  ...rest
}) {
  const [currentStep, setCurrentStep] = useState(initialStep);
  const stepsArray = Children.toArray(children);
  const totalSteps = stepsArray.length;
  const isCompleted = currentStep > totalSteps;
  const isLastStep = currentStep === totalSteps;

  const updateStep = (newStep) => {
    setCurrentStep(newStep);
    if (newStep > totalSteps) {
      onFinalStepCompleted();
    } else {
      onStepChange(newStep);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      updateStep(currentStep - 1);
    }
  };

  const handleNext = () => {
    if (!canNavigateNext(currentStep)) return;
    if (!isLastStep) {
      updateStep(currentStep + 1);
    }
  };

  const handleComplete = () => {
    if (!canNavigateNext(currentStep)) return;
    updateStep(totalSteps + 1);
  };

  return (
    <div className="w-full" {...rest}>
      {/* Step indicators */}
      <div className={`flex items-center justify-between px-2 mb-6 select-none ${stepContainerClassName}`}>
        {stepsArray.map((_, index) => {
          const stepNumber = index + 1;
          const isNotLastStep = index < totalSteps - 1;
          const status = currentStep === stepNumber ? 'active' : currentStep < stepNumber ? 'inactive' : 'complete';

          return (
            <React.Fragment key={stepNumber}>
              <div 
                onClick={() => {
                  // Only allow clicking backward or clicking forward if current steps validate
                  if (!disableStepIndicators) {
                    if (stepNumber < currentStep) {
                      updateStep(stepNumber);
                    } else if (stepNumber > currentStep) {
                      // Check validation for intermediate steps
                      let valid = true;
                      for (let s = currentStep; s < stepNumber; s++) {
                        if (!canNavigateNext(s)) {
                          valid = false;
                          break;
                        }
                      }
                      if (valid) updateStep(stepNumber);
                    }
                  }
                }}
                className={`relative flex items-center justify-center w-8 h-8 rounded-full border-2 font-bold text-xs transition-all duration-300 ${
                  disableStepIndicators ? 'pointer-events-none' : 'cursor-pointer'
                } ${
                  status === 'active' 
                    ? 'border-brand-500 bg-brand-500/25 text-brand-400 shadow-[0_0_12px_rgba(217,119,6,0.35)] scale-105' 
                    : status === 'complete' 
                      ? 'border-brand-500 bg-brand-500 text-white' 
                      : 'border-white/10 bg-white/5 text-white/40 hover:border-white/20'
                }`}
              >
                {status === 'complete' ? (
                  <Check size={13} className="stroke-[3]" />
                ) : (
                  <span>{stepNumber}</span>
                )}
              </div>
              
              {isNotLastStep && (
                <div className="flex-1 h-[2px] mx-2 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-brand-500 transition-all duration-500 ease-in-out" 
                    style={{ width: currentStep > stepNumber ? '100%' : '0%' }}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Content wrapper with smooth slide transition */}
      <div className="relative overflow-hidden w-full mb-6">
        <div 
          className="flex transition-transform duration-300 ease-out"
          style={{ 
            transform: `translateX(-${(currentStep - 1) * (100 / totalSteps)}%)`,
            width: `${totalSteps * 100}%`
          }}
        >
          {stepsArray.map((child, idx) => (
            <div key={idx} className="w-full shrink-0 px-1" style={{ width: `${100 / totalSteps}%` }}>
              {child}
            </div>
          ))}
        </div>
      </div>

      {/* Footer Nav */}
      {!isCompleted && (
        <div className={`flex items-center pt-2 gap-3 ${rest.onClose || currentStep !== 1 ? 'justify-between' : 'justify-end'} ${footerClassName}`}>
          {currentStep !== 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="btn-secondary flex-1 sm:flex-initial justify-center"
              {...backButtonProps}
            >
              {backButtonText}
            </button>
          ) : (
            rest.onClose && (
              <button
                type="button"
                onClick={rest.onClose}
                className="btn-secondary flex-1 sm:flex-initial justify-center"
              >
                Cancel
              </button>
            )
          )}
          <button 
            type="button"
            disabled={rest.saving}
            onClick={isLastStep ? handleComplete : handleNext} 
            className="btn-primary flex-1 sm:flex-initial justify-center min-w-[100px]" 
            {...nextButtonProps}
          >
            {rest.saving ? <span className="animate-pulse">Saving...</span> : isLastStep ? 'Complete' : nextButtonText}
          </button>
        </div>
      )}
    </div>
  );
}
