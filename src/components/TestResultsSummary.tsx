import React from "react";
import { Button } from "./ui/button";
import { Clock, CheckCircle, XCircle, HelpCircle, AlertCircle } from "lucide-react";

interface TestResultsSummaryProps {
  score: number;
  totalScore: number;
  accuracy: number;
  timeTaken: {
    minutes: number;
    seconds: number;
  };
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  partiallyCorrectAnswers: number;
  unattemptedQuestions: number;
  onViewSolutions: () => void;
}

const TestResultsSummary: React.FC<TestResultsSummaryProps> = ({
  score,
  totalScore,
  accuracy,
  timeTaken,
  totalQuestions,
  correctAnswers,
  incorrectAnswers,
  partiallyCorrectAnswers,
  unattemptedQuestions,
  onViewSolutions,
}) => {
  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-8 my-8">
      {/* Score Section */}
      <div className="text-center mb-8">
        <h2 className="text-gray-600 font-semibold uppercase tracking-wide mb-4">SCORE</h2>
        <div className="text-7xl font-bold text-blue-500 mb-2">{score}</div>
        <div className="text-gray-500 mb-4">OUT OF {totalScore}</div>
        
        <div className="flex items-center justify-center gap-2 text-amber-500 mb-6">
          <Clock className="h-5 w-5" />
          <span>{timeTaken.minutes} minutes, {timeTaken.seconds} seconds</span>
        </div>
        
        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
          <div 
            className="bg-blue-500 h-2.5 rounded-full" 
            style={{ width: `${accuracy}%` }}
          ></div>
        </div>
        <div className="text-gray-600 font-medium">{accuracy}% ACCURACY</div>
      </div>
      
      {/* Breakdown Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between py-4 border-b">
          <div className="flex items-center gap-3">
            <div className="bg-purple-100 p-2 rounded-full">
              <HelpCircle className="h-5 w-5 text-purple-500" />
            </div>
            <span className="font-medium">Total Questions</span>
          </div>
          <span className="font-bold text-lg">{totalQuestions}</span>
        </div>
        
        <div className="flex items-center justify-between py-4 border-b">
          <div className="flex items-center gap-3">
            <div className="bg-green-100 p-2 rounded-full">
              <CheckCircle className="h-5 w-5 text-green-500" />
            </div>
            <span className="font-medium">Correct Answers</span>
          </div>
          <span className="font-bold text-lg">{correctAnswers}</span>
        </div>
        
        <div className="flex items-center justify-between py-4 border-b">
          <div className="flex items-center gap-3">
            <div className="bg-red-100 p-2 rounded-full">
              <XCircle className="h-5 w-5 text-red-500" />
            </div>
            <span className="font-medium">Incorrect Answers</span>
          </div>
          <span className="font-bold text-lg">{incorrectAnswers}</span>
        </div>
        
        <div className="flex items-center justify-between py-4 border-b">
          <div className="flex items-center gap-3">
            <div className="bg-orange-100 p-2 rounded-full">
              <AlertCircle className="h-5 w-5 text-orange-500" />
            </div>
            <span className="font-medium">Partially Correct Answers</span>
          </div>
          <span className="font-bold text-lg">{partiallyCorrectAnswers}</span>
        </div>
        
        <div className="flex items-center justify-between py-4 border-b">
          <div className="flex items-center gap-3">
            <div className="bg-gray-100 p-2 rounded-full">
              <div className="h-5 w-5 rounded-full border-2 border-gray-400"></div>
            </div>
            <span className="font-medium">Unattempted Questions</span>
          </div>
          <span className="font-bold text-lg">{unattemptedQuestions}</span>
        </div>
      </div>
      
      {/* View Solutions Button */}
      <div className="text-center">
        <Button 
          onClick={onViewSolutions}
          className="w-full py-6 text-blue-500 bg-white border border-blue-500 hover:bg-blue-50 font-medium text-lg"
          variant="outline"
        >
          View Solutions
        </Button>
      </div>
    </div>
  );
};

export default TestResultsSummary;
