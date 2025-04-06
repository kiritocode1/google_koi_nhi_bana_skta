
import { CalendarClock, Clock, UserCircle2, Timer, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import TestInstructionsModal from "./TestInstructionsModal";

interface TestCardProps {
  id: string;
  title: string;
  instructor: string;
  date: string;
  time: string;
  duration: string;
  status: "ONLINE" | "OFFLINE";
}

const TestCard = ({ id, title, instructor, date, time, duration, status }: TestCardProps) => {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isInstructionsOpen, setIsInstructionsOpen] = useState(false);
  const navigate = useNavigate();

  // Check if the test is upcoming, ongoing, or past
  const testDate = new Date(date.replace(/\//g, "-"));
  const today = new Date();
  const isPast = testDate < today;

  // Handle start test button click
  const handleStartTest = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation(); // Prevent opening the details dialog
    setIsInstructionsOpen(true);
  };

  // Handle actual test start after instructions are read
  const handleStartAfterInstructions = () => {
    setIsInstructionsOpen(false);
    console.log(`Navigating to test with ID: ${id}`);
    navigate(`/take-test/${id}`);
  };

  // Format the date to be more readable
  const formattedDate = new Date(date.replace(/\//g, "-")).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  return (
    <>
      <div
        className="bg-white p-6 rounded-lg shadow-md transition-all hover:translate-y-[-5px] hover:shadow-lg border-l-4 border-gold relative cursor-pointer"
        onClick={() => setIsDetailsOpen(true)}
      >
        <h3 className="font-playfair text-lg text-primary font-medium mb-2 pr-24">{title}</h3>
        <div className="flex flex-wrap gap-5 text-text-light text-sm">
          <span className="flex items-center gap-1">
            <UserCircle2 className="h-4 w-4" />
            Created by {instructor}
          </span>
          <span className="flex items-center gap-1">
            <CalendarClock className="h-4 w-4" />
            {formattedDate}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {time}
          </span>
          <span className="flex items-center gap-1">
            <Timer className="h-4 w-4" />
            {duration}
          </span>
        </div>

        {/* Status badge */}
        <div
          className={cn(
            "absolute top-6 right-6 px-3 py-1 rounded-full text-xs font-semibold",
            status === "ONLINE"
              ? "bg-green-100 text-green-600"
              : "bg-amber-100 text-amber-600"
          )}
        >
          {status}
        </div>

        {/* Start Test button */}
        <div className="mt-4 flex justify-end">
          <Button
            size="sm"
            className="bg-gold hover:bg-gold/90 text-white"
            onClick={(e) => handleStartTest(e)}
            disabled={isPast}
          >
            {isPast ? "Test Ended" : "Start Test"}
          </Button>
        </div>
      </div>

      {/* Test Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
            <DialogDescription>
              Test details and information
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-sm font-medium">Instructor:</span>
              <span className="col-span-3">{instructor}</span>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-sm font-medium">Date:</span>
              <span className="col-span-3">{formattedDate}</span>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-sm font-medium">Time:</span>
              <span className="col-span-3">{time}</span>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-sm font-medium">Duration:</span>
              <span className="col-span-3">{duration}</span>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-sm font-medium">Status:</span>
              <span className="col-span-3">
                <span
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold",
                    status === "ONLINE"
                      ? "bg-green-100 text-green-600"
                      : "bg-amber-100 text-amber-600"
                  )}
                >
                  {status}
                </span>
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDetailsOpen(false)}
            >
              Close
            </Button>
            <Button
              className="bg-gold hover:bg-gold/90 text-white"
              onClick={() => {
                setIsDetailsOpen(false);
                handleStartTest();
              }}
              disabled={isPast}
            >
              {isPast ? "Test Ended" : "Start Test"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Instructions Modal */}
      <TestInstructionsModal
        isOpen={isInstructionsOpen}
        onClose={() => setIsInstructionsOpen(false)}
        onStartTest={handleStartAfterInstructions}
        testTitle={title}
      />
    </>
  );
};

export default TestCard;
