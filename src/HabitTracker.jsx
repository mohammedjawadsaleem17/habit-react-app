import React, { useState, useEffect } from "react";
import {
  CheckCircle,
  X,
  BarChart3,
  Calendar,
  TrendingUp,
  Award,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import './index.css'

const HabitTracker = () => {
  const [currentPage, setCurrentPage] = useState("main");
  const [todayStatus, setTodayStatus] = useState(null);
  const [responseMessage, setResponseMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [statsData, setStatsData] = useState([]);
  const [showResponse, setShowResponse] = useState(false);
  const [serverStatus, setServerStatus] = useState("cold"); // 'cold', 'warming', 'ready'
  const [currentClickStatus, setCurrentClickStatus] = useState(null); // Track which button was clicked

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const todayDate = getTodayDate();

  // Server warming function
  const warmServer = async () => {
    try {
      setServerStatus("warming");
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout for ping

      await fetch("https://habit-1-jw7x.onrender.com/habit", {
        method: "GET",
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      setServerStatus("ready");
    } catch (error) {
      // If ping fails, server is still cold
      setServerStatus("cold");
    }
  };

  // Keep server warm with periodic pings
  useEffect(() => {
    // Initial server warm-up
    warmServer();

    // Set up periodic pings every 10 minutes to keep server warm
    const keepWarmInterval = setInterval(() => {
      warmServer();
    }, 10 * 60 * 1000); // 10 minutes

    return () => clearInterval(keepWarmInterval);
  }, []);

  // Handle habit tracking
  const handleHabitClick = async (status) => {
    setIsLoading(true);
    setCurrentClickStatus(status); // Track which button was clicked

    try {
      // Pre-warm server if it's cold
      if (serverStatus === "cold") {
        setServerStatus("warming");
      }

      const response = await fetch("https://habit-1-jw7x.onrender.com/habit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          localDate: todayDate,
          status: status,
        }),
      });

      const data = await response.json();
      setTodayStatus(status);
      setResponseMessage(data.message);
      setServerStatus("ready");

      // Show response modal after getting the backend response
      setShowResponse(true);

      // Hide response after 4 seconds
      setTimeout(() => setShowResponse(false), 4000);
    } catch (error) {
      console.error("Error submitting habit:", error);
      setResponseMessage("Server is starting up, please wait and try again...");
      setShowResponse(true);
      setTimeout(() => setShowResponse(false), 4000);
    } finally {
      setIsLoading(false);
      setCurrentClickStatus(null);
    }
  };

  // Fetch statistics
  const fetchStats = async () => {
    try {
      setServerStatus("warming");
      const response = await fetch("https://habit-1-jw7x.onrender.com/habit");
      const data = await response.json();
      setStatsData(data);
      setServerStatus("ready");
    } catch (error) {
      console.error("Error fetching stats:", error);
      setServerStatus("cold");
    }
  };

  useEffect(() => {
    if (currentPage === "stats") {
      fetchStats();
    }
  }, [currentPage]);

  // Calculate statistics
  const calculateStats = () => {
    if (!statsData.length) return { successRate: 0, streak: 0, totalDays: 0 };

    const successCount = statsData.filter((item) => item.status).length;
    const totalDays = statsData.length;
    const successRate = Math.round((successCount / totalDays) * 100);

    return { successRate, totalDays, successCount };
  };

  const stats = calculateStats();

  // Prepare chart data
  const chartData = statsData.map((item) => ({
    date: new Date(item.localDate).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    success: item.status ? 1 : 0,
    status: item.status ? "Success" : "Failed",
  }));

  const pieData = [
    { name: "Success", value: stats.successCount, color: "#10B981" },
    {
      name: "Failed",
      value: stats.totalDays - stats.successCount,
      color: "#EF4444",
    },
  ];

  if (currentPage === "stats") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-4">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrentPage("main")}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
              <span>Back</span>
            </button>
            <h1 className="text-xl font-bold text-gray-800">Statistics</h1>
            <div className="w-12"></div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded-2xl p-4 shadow-lg border border-gray-100">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="w-5 h-5 text-green-500" />
                <span className="text-sm font-medium text-gray-600">
                  Success Rate
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-800">
                {stats.successRate}%
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-lg border border-gray-100">
              <div className="flex items-center space-x-2 mb-2">
                <Calendar className="w-5 h-5 text-blue-500" />
                <span className="text-sm font-medium text-gray-600">
                  Total Days
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-800">
                {stats.totalDays}
              </div>
            </div>
          </div>

          {/* Progress Chart */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Progress Over Time
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => [
                    value === 1 ? "Success" : "Failed",
                    "Status",
                  ]}
                  labelStyle={{ color: "#374151" }}
                />
                <Line
                  type="monotone"
                  dataKey="success"
                  stroke="#8B5CF6"
                  strokeWidth={3}
                  dot={{ fill: "#8B5CF6", strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: "#8B5CF6" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Success/Failure Distribution */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Success Distribution
            </h3>
            <div className="flex justify-center">
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center space-x-4 mt-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">
                  Success ({stats.successCount})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-sm text-gray-600">
                  Failed ({stats.totalDays - stats.successCount})
                </span>
              </div>
            </div>
          </div>

          {/* Recent Activity Table */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Recent Activity
            </h3>
            <div className="space-y-3">
              {statsData
                .slice(-5)
                .reverse()
                .map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                  >
                    <div className="flex items-center space-x-3">
                      {item.status ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <X className="w-5 h-5 text-red-500" />
                      )}
                      <span className="font-medium text-gray-800">
                        {new Date(item.localDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        item.status
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {item.status ? "Success" : "Failed"}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-6">
        <div className="flex items-center space-x-2">
          <Award className="w-6 h-6 text-purple-600" />
          <h1 className="text-xl font-bold text-gray-800">
            Mohammed Jawad's Habit Tracker
          </h1>
          {/* Server Status Indicator */}
          <div className="flex items-center ml-2">
            <div
              className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                serverStatus === "ready"
                  ? "bg-green-400"
                  : serverStatus === "warming"
                  ? "bg-yellow-400 animate-pulse"
                  : "bg-red-400"
              }`}
            ></div>
          </div>
        </div>
        <button
          onClick={() => setCurrentPage("stats")}
          className="flex items-center space-x-2 bg-white rounded-full px-4 py-2 shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-300 hover:scale-105"
        >
          <BarChart3 className="w-4 h-4 text-purple-600" />
          <span className="text-sm font-medium text-gray-700">Stats</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 pb-20">
        {/* Date Display */}
        <div className="mb-12 text-center">
          <div className="bg-white rounded-3xl p-6 shadow-2xl border border-gray-100">
            <div className="text-sm font-medium text-purple-600 mb-2">
              Today
            </div>
            <div className="text-3xl font-bold text-gray-800">
              {new Date(todayDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-8 mb-8">
          {/* Success Button */}
          <button
            onClick={() => handleHabitClick(true)}
            disabled={isLoading || todayStatus !== null}
            className={`group relative bg-gradient-to-r from-green-400 to-green-500 hover:from-green-500 hover:to-green-600 text-white rounded-full p-8 shadow-2xl transition-all duration-300 transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
              todayStatus === true ? "ring-4 ring-green-300" : ""
            }`}
          >
            {isLoading ? (
              <div className="w-12 h-12 flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              <CheckCircle className="w-12 h-12" />
            )}
          </button>

          {/* Failure Button */}
          <button
            onClick={() => handleHabitClick(false)}
            disabled={isLoading || todayStatus !== null}
            className={`group relative bg-gradient-to-r from-red-400 to-red-500 hover:from-red-500 hover:to-red-600 text-white rounded-full p-8 shadow-2xl transition-all duration-300 transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
              todayStatus === false ? "ring-4 ring-red-300" : ""
            }`}
          >
            {isLoading ? (
              <div className="w-12 h-12 flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              <X className="w-12 h-12" />
            )}
          </button>
        </div>

        {/* Loading State Message */}
        {isLoading && (
          <div className="text-center mb-8">
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 max-w-sm mx-auto">
              <div className="flex items-center justify-center space-x-3 mb-3">
                <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-lg font-semibold text-gray-800">
                  {serverStatus === "cold" || serverStatus === "warming"
                    ? "Waking up server..."
                    : "Processing..."}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                {serverStatus === "cold" || serverStatus === "warming"
                  ? "This might take up to 50 seconds on first use"
                  : "Almost done!"}
              </p>
              <div className="mt-3 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-purple-600 h-2 rounded-full animate-pulse"
                  style={{ width: "70%" }}
                ></div>
              </div>
            </div>
          </div>
        )}

       

        {/* Status Message */}
        {todayStatus !== null && !showResponse && (
          <div
            className={`text-center p-4 rounded-2xl ${
              todayStatus
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            <p className="font-medium">
              {todayStatus
                ? "✅ Great job! You completed your habit today!"
                : "❌ No worries, tomorrow is a new day!"}
            </p>
          </div>
        )}
      </div>

      {/* Response Popup */}
      {showResponse && !isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div
            className={`bg-white rounded-3xl p-8 shadow-2xl max-w-sm w-full transform transition-all duration-300 ${
              showResponse ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          >
            <div className="text-center">
              {todayStatus ? (
                <div>
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">
                    Awesome! 🎉
                  </h3>
                  <p className="text-gray-600">{responseMessage}</p>
                </div>
              ) : (
                <div>
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <X className="w-8 h-8 text-red-500" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">
                    Oops! 💸
                  </h3>
                  <p className="text-gray-600 mb-4">
                    Please pay ₹100 fine as punishment
                  </p>
                  {responseMessage && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                      <p className="text-sm text-yellow-800 font-medium">
                        {responseMessage}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={() => setShowResponse(false)}
              className="w-full mt-6 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-3 px-6 rounded-xl transition-colors duration-200"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HabitTracker;
