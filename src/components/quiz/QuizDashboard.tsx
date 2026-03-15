"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { BookOpen, Eye } from "lucide-react"
import QuestionForm from "./QuestionForm" // same folder

const quizSessions = [
  { student: "Rahul Sharma", quiz: "Physics Basics", subject: "Physics", marks: "18 / 20", date: "2026-01-12", status: "Passed" },
  { student: "Anjali Verma", quiz: "Chemical Reactions", subject: "Chemistry", marks: "12 / 20", date: "2026-01-13", status: "Failed" },
  { student: "Rohit Singh", quiz: "Trigonometry", subject: "Mathematics", marks: "17 / 20", date: "2026-01-14", status: "Passed" },
]

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  )
}

export default function QuizDashboard() {
  const [search, setSearch] = useState("")
  const [subjectFilter, setSubjectFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [showCreate, setShowCreate] = useState(false)

  const filteredSessions = quizSessions.filter((s) => {
    return (
      (s.student.toLowerCase().includes(search.toLowerCase()) ||
        s.quiz.toLowerCase().includes(search.toLowerCase())) &&
      (subjectFilter ? s.subject === subjectFilter : true) &&
      (statusFilter ? s.status === statusFilter : true)
    )
  })

  if (showCreate) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Create Quiz</h1>
          <Button variant="outline" onClick={() => setShowCreate(false)}>
            Back to dashboard
          </Button>
        </div>
        <QuestionForm />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Quiz</h1>
        <Button className="bg-orange-500 text-white" onClick={() => setShowCreate(true)}>
          Create Quiz
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Stat title="Total Quizzes" value="24" />
        <Stat title="Quiz Attempted" value="1,120" />
        <Stat title="Active Quizzes" value="12" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Student Session Log
          </CardTitle>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap gap-3 mb-4">
            <Input
              placeholder="Search student or quiz..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full md:w-64"
            />

            <select className="border rounded-md px-3 py-2" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option value="">All Subjects</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Mathematics">Mathematics</option>
            </select>

            <select className="border rounded-md px-3 py-2" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="Passed">Passed</option>
              <option value="Failed">Failed</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border rounded-lg">
              <thead className="bg-black text-white">
                <tr>
                  <th className="p-3 text-left">Sr No.</th>
                  <th className="p-3 text-left">Student</th>
                  <th className="p-3 text-left">Quiz</th>
                  <th className="p-3 text-left">Subject</th>
                  <th className="p-3 text-left">Marks</th>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((s, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-3">{i + 1}</td>
                    <td className="p-3">{s.student}</td>
                    <td className="p-3">{s.quiz}</td>
                    <td className="p-3">{s.subject}</td>
                    <td className="p-3 font-medium">{s.marks}</td>
                    <td className="p-3">{s.date}</td>
                    <td className="p-3">
                      <Badge className={s.status === "Passed" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" /> View Result
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredSessions.length === 0 && (
              <p className="text-center text-muted-foreground py-6">No records found</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
