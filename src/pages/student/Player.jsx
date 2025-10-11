import React, { useContext, useEffect, useState } from 'react'
import { AppContext } from '../../context/AppContext'
import { useParams } from 'react-router-dom'
import { assets } from '../../assets/assets'
import humanizeDuration from 'humanize-duration'
import YouTube from 'react-youtube'
import Footer from '../../components/student/Footer'
import Rating from '../../components/student/Rating'
import axios from 'axios'
import { toast } from 'react-toastify'
import Loading from '../../components/student/Loading'

const Player = () => {
  const {
    enrolledCourses,
    calculateChapterTime,
    backendUrl,
    getToken,
    userData,
    fetchUserEnrolledCourses,
  } = useContext(AppContext)

  const { courseId } = useParams()
  const [courseData, setCourseData] = useState(null)
  const [openSections, setOpenSections] = useState({})
  const [playerData, setPlayerData] = useState(null)
  const [progressData, setProgressData] = useState({ lectureCompleted: [] })
  const [initialRating, setInitialRating] = useState(0)

  // Load course data and user rating
  useEffect(() => {
    if (!enrolledCourses.length) return
    const enrollment = enrolledCourses.find(e => e.course?._id === courseId)
    if (enrollment?.course) {
      setCourseData(enrollment.course)
      const ratingObj = enrollment.course.courseRatings?.find(r => r.userId === userData._id)
      if (ratingObj) setInitialRating(ratingObj.rating)
    }
  }, [enrolledCourses, courseId, userData])

  // Load course progress
  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const token = await getToken()
        const { data } = await axios.post(
          backendUrl + '/api/user/get-course-progress',
          { courseId },
          { headers: { Authorization: `Bearer ${token}` } }
        )
        if (data.success) setProgressData(data.progressData)
      } catch (err) {
        toast.error(err.message)
      }
    }
    fetchProgress()
  }, [courseId])

  const toggleSection = index => {
    setOpenSections(prev => ({ ...prev, [index]: !prev[index] }))
  }

  const markLectureAsCompleted = async lectureId => {
    if (!lectureId) return
    try {
      const token = await getToken()
      const { data } = await axios.post(
        backendUrl + '/api/user/update-course-progress',
        { courseId, lectureId },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success) {
        toast.success(data.message)
        // Refresh progress immediately
        const { data: updated } = await axios.post(
          backendUrl + '/api/user/get-course-progress',
          { courseId },
          { headers: { Authorization: `Bearer ${token}` } }
        )
        if (updated.success) setProgressData(updated.progressData)
      } else {
        toast.error(data.message)
      }
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleRate = async rating => {
    try {
      const token = await getToken()
      const { data } = await axios.post(
        backendUrl + '/api/user/add-rating',
        { courseId, rating },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success || data.message === 'Rating added') {
        toast.success(data.message, { icon: '✅' })
        fetchUserEnrolledCourses()
      } else {
        toast.error(data.message)
      }
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (!courseData) return <Loading />

  const getYouTubeId = url => {
    try {
      // Extract video ID from full URL
      const regex = /(?:\?v=|\/embed\/|\.be\/)([a-zA-Z0-9_-]{11})/
      const match = url.match(regex)
      return match ? match[1] : url
    } catch {
      return url
    }
  }

  return (
    <>
      <div className="p-4 sm:p-10 flex flex-col-reverse md:grid md:grid-cols-2 gap-10 md:px-36">
        {/* Left column */}
        <div className="text-gray-800">
          <h2 className="text-xl font-semibold">Course Structure</h2>
          <div className="pt-5">
            {courseData.courseContent.map((chapter, index) => (
              <div key={index} className="border border-gray-300 bg-white mb-2 rounded">
                <div
                  className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
                  onClick={() => toggleSection(index)}
                >
                  <div className="flex items-center gap-2">
                    <img
                      className={`transform transition-transform ${
                        openSections[index] ? 'rotate-180' : ''
                      }`}
                      src={assets.down_arrow_icon}
                      alt="arrow icon"
                    />
                    <p className="font-medium md:text-base text-sm">{chapter.chapterTitle}</p>
                  </div>
                  <p className="text-sm md:text-default">
                    {chapter.chapterContent.length} lectures - {calculateChapterTime(chapter)}
                  </p>
                </div>

                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    openSections[index] ? 'max-h-96' : 'max-h-0'
                  }`}
                >
                  <ul className="list-disc md:pl-10 pl-4 pr-4 py-2 text-gray-600 border-t border-gray-300">
                    {chapter.chapterContent.map((lecture, i) => (
                      <li key={i} className="flex items-start gap-2 py-1">
                        <img
                          src={
                            progressData?.lectureCompleted?.includes(lecture._id)
                              ? assets.blue_tick_icon
                              : assets.play_icon
                          }
                          alt="icon"
                          className="w-4 h-4 mt-1"
                        />
                        <div className="flex items-center justify-between w-full text-gray-800 text-xs md:text-default">
                          <p>{lecture.lectureTitle}</p>
                          <div className="flex gap-2">
                            <p
                              onClick={() =>
                                setPlayerData({
                                  ...lecture,
                                  lectureId: lecture._id,
                                  chapter: index + 1,
                                  lecture: i + 1,
                                })
                              }
                              className="text-blue-500 cursor-pointer"
                            >
                              Watch
                            </p>
                            <p>
                              {humanizeDuration(lecture.lectureDuration * 60 * 1000, {
                                units: ['h', 'm'],
                              })}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 py-3 mt-10">
            <h1 className="text-xl font-bold">Rate this Course:</h1>
            <Rating initialRating={initialRating} onRate={handleRate} />
          </div>
        </div>

        {/* Right column */}
        <div className="md:mt-10">
          {playerData ? (
            <div>
              <YouTube
                videoId={getYouTubeId(playerData.lectureUrl)}
                iframeClassName="w-full aspect-video"
              />
              <div className="flex justify-between items-center mt-1">
                <p>
                  {playerData.chapter}.{playerData.lecture} {playerData.lectureTitle}
                </p>
                <button
                  onClick={() => markLectureAsCompleted(playerData.lectureId)}
                  disabled={progressData?.lectureCompleted?.includes(playerData.lectureId)}
                  className="text-blue-600"
                >
                  {progressData?.lectureCompleted?.includes(playerData.lectureId)
                    ? 'Completed ✅'
                    : 'Mark Complete'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <img
                src={courseData.courseThumbnail}
                alt={courseData.courseTitle}
                className="rounded-lg shadow-md w-full object-cover mb-4 max-w-md"
              />
              <div className="text-gray-600 text-sm mb-2">
                <strong>Duration:</strong>{' '}
                {humanizeDuration(
                  courseData.courseContent.reduce(
                    (acc, chapter) =>
                      acc +
                      (chapter.chapterContent?.reduce((a, l) => a + (l.lectureDuration || 0), 0) ||
                        0),
                    0
                  ) * 60 * 1000,
                  { units: ['h', 'm'] }
                )}
              </div>
              <div className="text-gray-600 text-sm mb-2">
                <strong>Lectures:</strong>{' '}
                {courseData.courseContent.reduce(
                  (acc, chapter) => acc + (chapter.chapterContent?.length || 0),
                  0
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  )
}

export default Player
