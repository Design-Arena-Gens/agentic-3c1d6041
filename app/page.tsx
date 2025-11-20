'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { v4 as uuidv4 } from 'uuid'

type Associate = {
  id: string
  name: string
  email: string
}

type ScheduledTask = {
  id: string
  title: string
  description: string
  assignedTo: string
  scheduledFor: string
  frequency: 'once' | 'daily' | 'weekly' | 'monthly'
  status: 'pending' | 'sent' | 'completed'
  createdAt: string
}

type SentNotification = {
  id: string
  taskId: string
  taskTitle: string
  assignedTo: string
  sentAt: string
}

export default function Home() {
  const [associates, setAssociates] = useState<Associate[]>([])
  const [tasks, setTasks] = useState<ScheduledTask[]>([])
  const [notifications, setNotifications] = useState<SentNotification[]>([])

  const [newAssociate, setNewAssociate] = useState({ name: '', email: '' })
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assignedTo: '',
    scheduledFor: '',
    frequency: 'once' as const
  })

  useEffect(() => {
    const stored = localStorage.getItem('workSchedulerData')
    if (stored) {
      const data = JSON.parse(stored)
      setAssociates(data.associates || [])
      setTasks(data.tasks || [])
      setNotifications(data.notifications || [])
    }
  }, [])

  useEffect(() => {
    if (associates.length > 0 || tasks.length > 0 || notifications.length > 0) {
      localStorage.setItem('workSchedulerData', JSON.stringify({
        associates,
        tasks,
        notifications
      }))
    }
  }, [associates, tasks, notifications])

  useEffect(() => {
    const interval = setInterval(() => {
      checkAndSendTasks()
    }, 10000)
    return () => clearInterval(interval)
  }, [tasks, associates])

  const checkAndSendTasks = () => {
    const now = new Date()

    setTasks(prevTasks => {
      const updatedTasks = [...prevTasks]
      let hasChanges = false

      updatedTasks.forEach(task => {
        if (task.status === 'pending') {
          const scheduledDate = new Date(task.scheduledFor)

          if (scheduledDate <= now) {
            task.status = 'sent'
            hasChanges = true

            const associate = associates.find(a => a.id === task.assignedTo)
            if (associate) {
              const notification: SentNotification = {
                id: uuidv4(),
                taskId: task.id,
                taskTitle: task.title,
                assignedTo: associate.name,
                sentAt: new Date().toISOString()
              }

              setNotifications(prev => [notification, ...prev])

              if (task.frequency !== 'once') {
                const newTask = createRecurringTask(task)
                updatedTasks.push(newTask)
              }
            }
          }
        }
      })

      return hasChanges ? updatedTasks : prevTasks
    })
  }

  const createRecurringTask = (task: ScheduledTask): ScheduledTask => {
    const currentDate = new Date(task.scheduledFor)
    let nextDate = new Date(currentDate)

    switch (task.frequency) {
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1)
        break
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7)
        break
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1)
        break
    }

    return {
      ...task,
      id: uuidv4(),
      scheduledFor: nextDate.toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString()
    }
  }

  const addAssociate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newAssociate.name || !newAssociate.email) return

    const associate: Associate = {
      id: uuidv4(),
      name: newAssociate.name,
      email: newAssociate.email
    }

    setAssociates([...associates, associate])
    setNewAssociate({ name: '', email: '' })
  }

  const addTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.title || !newTask.assignedTo || !newTask.scheduledFor) return

    const task: ScheduledTask = {
      id: uuidv4(),
      title: newTask.title,
      description: newTask.description,
      assignedTo: newTask.assignedTo,
      scheduledFor: new Date(newTask.scheduledFor).toISOString(),
      frequency: newTask.frequency,
      status: 'pending',
      createdAt: new Date().toISOString()
    }

    setTasks([...tasks, task])
    setNewTask({
      title: '',
      description: '',
      assignedTo: '',
      scheduledFor: '',
      frequency: 'once'
    })
  }

  const deleteAssociate = (id: string) => {
    setAssociates(associates.filter(a => a.id !== id))
  }

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id))
  }

  const completeTask = (id: string) => {
    setTasks(tasks.map(t =>
      t.id === id ? { ...t, status: 'completed' } : t
    ))
  }

  const pendingTasks = tasks.filter(t => t.status === 'pending')
  const sentTasks = tasks.filter(t => t.status === 'sent')
  const completedTasks = tasks.filter(t => t.status === 'completed')

  return (
    <main className="min-h-screen p-8 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Work Automation Scheduler
          </h1>
          <p className="text-xl text-gray-600">
            Automatically schedule and send work assignments to your associates
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Add Associate</h2>
            <form onSubmit={addAssociate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={newAssociate.name}
                  onChange={(e) => setNewAssociate({ ...newAssociate, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={newAssociate.email}
                  onChange={(e) => setNewAssociate({ ...newAssociate, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="john@example.com"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
              >
                Add Associate
              </button>
            </form>

            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3 text-gray-800">Associates ({associates.length})</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {associates.map(associate => (
                  <div key={associate.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                    <div>
                      <p className="font-medium text-gray-900">{associate.name}</p>
                      <p className="text-sm text-gray-600">{associate.email}</p>
                    </div>
                    <button
                      onClick={() => deleteAssociate(associate.id)}
                      className="text-red-600 hover:text-red-800 font-medium"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Schedule Task</h2>
            <form onSubmit={addTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Weekly report submission"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Submit weekly progress report..."
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Assign To
                </label>
                <select
                  value={newTask.assignedTo}
                  onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Associate</option>
                  {associates.map(associate => (
                    <option key={associate.id} value={associate.id}>
                      {associate.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Schedule For
                </label>
                <input
                  type="datetime-local"
                  value={newTask.scheduledFor}
                  onChange={(e) => setNewTask({ ...newTask, scheduledFor: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Frequency
                </label>
                <select
                  value={newTask.frequency}
                  onChange={(e) => setNewTask({ ...newTask, frequency: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="once">One Time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors font-medium"
              >
                Schedule Task
              </button>
            </form>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-bold mb-4 text-gray-800">
              Pending Tasks ({pendingTasks.length})
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {pendingTasks.map(task => {
                const associate = associates.find(a => a.id === task.assignedTo)
                return (
                  <div key={task.id} className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                    <h4 className="font-semibold text-gray-900">{task.title}</h4>
                    {task.description && (
                      <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                    )}
                    <p className="text-sm text-gray-700 mt-2">
                      <strong>Assigned to:</strong> {associate?.name}
                    </p>
                    <p className="text-sm text-gray-700">
                      <strong>Scheduled:</strong> {format(new Date(task.scheduledFor), 'MMM d, yyyy h:mm a')}
                    </p>
                    <p className="text-sm text-gray-700">
                      <strong>Frequency:</strong> {task.frequency}
                    </p>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="mt-2 text-sm text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-bold mb-4 text-gray-800">
              Sent Tasks ({sentTasks.length})
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {sentTasks.map(task => {
                const associate = associates.find(a => a.id === task.assignedTo)
                return (
                  <div key={task.id} className="p-4 bg-blue-50 border border-blue-200 rounded-md">
                    <h4 className="font-semibold text-gray-900">{task.title}</h4>
                    {task.description && (
                      <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                    )}
                    <p className="text-sm text-gray-700 mt-2">
                      <strong>Assigned to:</strong> {associate?.name}
                    </p>
                    <button
                      onClick={() => completeTask(task.id)}
                      className="mt-2 text-sm text-green-600 hover:text-green-800"
                    >
                      Mark Complete
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-bold mb-4 text-gray-800">
              Completed Tasks ({completedTasks.length})
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {completedTasks.map(task => {
                const associate = associates.find(a => a.id === task.assignedTo)
                return (
                  <div key={task.id} className="p-4 bg-green-50 border border-green-200 rounded-md">
                    <h4 className="font-semibold text-gray-900">{task.title}</h4>
                    {task.description && (
                      <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                    )}
                    <p className="text-sm text-gray-700 mt-2">
                      <strong>Assigned to:</strong> {associate?.name}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4 text-gray-800">
            Recent Notifications ({notifications.length})
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {notifications.map(notification => (
              <div key={notification.id} className="p-3 bg-indigo-50 border border-indigo-200 rounded-md flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-900">
                    Task "{notification.taskTitle}" sent to {notification.assignedTo}
                  </p>
                  <p className="text-sm text-gray-600">
                    {format(new Date(notification.sentAt), 'MMM d, yyyy h:mm:ss a')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
