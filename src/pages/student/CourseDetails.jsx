import React, { useContext, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AppContext } from '../../context/AppContext'
import Loading from '../../components/student/Loading'
import { assets } from '../../assets/assets'
import humanizeDuration from 'humanize-duration'
import Footer from '../../components/student/Footer'
import YouTube from 'react-youtube'
import axios from 'axios'
import { toast } from 'react-toastify'

const CourseDetails = () => {

  const {id} = useParams()

  const [courseData, setCourseData] = useState(null)
  const [openSections, setOpenSections] = useState({})
  const [isAlreadyEnrolled, setIsAlreadyEnrolled] = useState(false)
  const [playerData, setPlayerData] = useState(null)

  const {allCourses, calculateRating, calculateNoOfLectures,
    calculateCourseDuration, calculateChapterTime, currency, backendUrl, userData
  ,getToken} = useContext(AppContext)

  const fetchCourseData = async ()=> {
    try {
      const {data} = await axios.get(backendUrl + '/api/course/' + id)
      if(data.success){
        setCourseData(data.course)
      }else{
        toast.error(data.message)
      }
      
    } catch (error) {
       toast.error(error.message)
    }
  }

const enrolledCourses = async ()=>{
  try {
    if(!userData){
      return toast.warn('Login to Enroll')

    }
    if(isAlreadyEnrolled){
      return toast.warn('Already Enrolled')
    }
     const token = await getToken();

  const {data} = await axios.post(backendUrl + '/api/user/purchase',{courseId: courseData._id},
      {headers: {Authorization: `Bearer ${token}`}}
     )
     if(data.success){
      const {session_url} = data
      window.location.replace(session_url)
     }else{
      toast.error(data.message)
     }

     
  } catch (error) {
    toast.error(error.message)
  }
}

  useEffect(()=>{
    fetchCourseData()
  },[])

    useEffect(()=>{
    if(userData && courseData && Array.isArray(userData.enrolledCourses)){
      setIsAlreadyEnrolled(userData.enrolledCourses.includes(courseData._id))
    } else {
      setIsAlreadyEnrolled(false);
    }
  },[userData, courseData])

  // Debug: log courseData
  useEffect(() => {
    console.log('CourseDetails courseData:', courseData);
  }, [courseData]);

  const toggleSection = (index) => {
    setOpenSections((prev)=>(
      {...prev,
        [index]: !prev[index],
      }
    ))
  }
 
  if (!courseData) {
    return <div className='md:px-36 px-8 pt-10'><h2>Loading course details...</h2></div>;
  }

  if (!Array.isArray(courseData.courseContent) || courseData.courseContent.length === 0) {
    return <div className='md:px-36 px-8 pt-10'><h2>No course structure available.</h2></div>;
  }

  return (
    <>
    <div className='flex md:flex-row flex-col-reverse gap-10 relative items-start justify-between md:px-36 px-8 md:pt-30 pt-20 text-left bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700 rounded-xl shadow-xl'>
      {/* Remove or darken the background overlay */}
      {/* <div className='absolute top-0 left-0 w-full h-section-height -z-1 bg-gradient-to-b from-cyan-100/70'></div> */}
      
      {/* left column */}
  <div className="flex-1 text-gray-100">
        {/* Course Type Badge */}
        {courseData.courseType && (
          <div className="inline-block mb-3 px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 font-bold text-xs tracking-wide shadow-sm border border-yellow-300">
            {courseData.courseType.toUpperCase()}
          </div>
        )}
  <h1 className="md:text-course-details-heading-large text-course-details-heading-small font-bold text-white mb-2 drop-shadow-lg">{courseData.courseTitle}</h1>
        <p className="text-gray-300 text-sm mb-2">
          <strong>Type:</strong> {courseData.courseType || <span className="italic text-gray-400">N/A</span>}
        </p>
        <p className="text-white text-lg font-semibold mb-2">
          <strong>Duration:</strong> <span className="font-bold">{calculateCourseDuration(courseData)}</span>
        </p>
        <p className="pt-4 md:text-base text-sm text-gray-200" dangerouslySetInnerHTML={{__html: courseData.courseDescription?.slice(0,200) || ''}}>{}</p>

        {/* review and ratings */}
        <div className='flex items-center space-x-2 pt-3 pb-1 text-sm'>
          <p>{calculateRating(courseData)}</p>
          {/* Usable/interactive rating stars */}
          <div className='flex'>
            {[1,2,3,4,5].map((star) => (
              <span
                key={star}
                onClick={() => alert(`You rated ${star} star(s)!`)}
                className={`cursor-pointer w-5 h-5 inline-block ${star <= Math.floor(calculateRating(courseData)) ? 'text-yellow-400' : 'text-gray-400'}`}
                title={`Rate ${star} star${star > 1 ? 's' : ''}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20" className="w-5 h-5">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.175c.969 0 1.371 1.24.588 1.81l-3.38 2.455a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.38-2.455a1 1 0 00-1.175 0l-3.38 2.455c-.784.57-1.838-.196-1.54-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.175a1 1 0 00.95-.69l1.286-3.967z" />
                </svg>
              </span>
            ))}
          </div>
          <p className='text-blue-400'>({courseData.courseRatings?.length || 0}{(courseData.courseRatings?.length || 0) > 1 ? 'ratings' : 'rating'})</p>
          <p>{courseData.enrolledStudents?.length || 0} {(courseData.enrolledStudents?.length || 0) > 1 ? 'students' : 'student'}</p>
        </div>

        <p className='text-sm'>Course by <span className='text-blue-600 underline'>{courseData.educator.name}</span></p>

        <div className='pt-8'>
          <h2 className='text-2xl font-extrabold text-white drop-shadow-lg tracking-wide mb-4'>Course Structure</h2>

          <div className='pt-5'>
            {courseData.courseContent.map((chapter, index)=>(
              <div key={index} className='border-2 border-yellow-400 bg-gray-900 mb-4 rounded-lg shadow-lg'>
                <div className='flex items-center justify-between px-4 py-3 cursor-pointer select-none' onClick={()=> toggleSection(index)}>
                  <div className='flex items-center gap-2'>
                    <img className={`transform transition-tranform ${openSections[index] ? 'rotate-180' : ''}`} src={assets.down_arrow_icon} alt="arrow icon" />
                    <p className='font-medium md:text-base text-sm'>{chapter.chapterTitle}</p>
                  </div>
                  <p className='text-sm md:text-default'>{chapter.chapterContent.length} lectures - 
                    {calculateChapterTime(chapter)}</p>
                </div>

                <div className={`overflow-hidden transition-all duration-300 ${openSections[index] ? 'max-h-96' : 'max-h-0'}`}>
                  <ul className='list-disc md:pl-10 pl-4 pr-4 py-2 text-gray-600 border-t border-gray-300'>
                    {chapter.chapterContent.map((lecture, i)=> (
                      <li key={i} className='flex items-start gap-2 py-1'>
                        <img src={assets.play_icon} alt="play icon" className='w-4 h-4 mt-1' />
                        <div className='flex items-center justify-between w-full text-gray-800 text-xs md:text-default'>
                            <p className="font-bold text-lg text-white drop-shadow">
                                {lecture.lectureTitle}
                              </p>
                          <div className='flex gap-2 items-center'>
                            {lecture.isPreviewFree && <p 
                            onClick={()=> setPlayerData({
                              videoId: lecture.lectureUrl.split('/').pop()
                            })}
                            className='text-blue-500 cursor-pointer'>Preview</p>}
                            <span className="text-white text-base font-semibold ml-2">
                              {humanizeDuration(lecture.lectureDuration * 60 * 1000, {units: ['h','m']})}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className='py-20 text-sm md:text-default'>
          <h3 className='text-xl font-semibold text-gray-800'>Course Description</h3>
          <p className='pt-3 rich-text' dangerouslySetInnerHTML={{__html: courseData.courseDescription}}></p>
        </div>

      </div>

      {/* right column */}
      <div className='max-w-course-card z-10 shadow-custom-card rounded-t md:rounded-none overflow-hidden bg-white min-w-[300px] sm:min-w-[420px] flex flex-col items-center'>
        <div style={{ position: "relative", width: "100%" }}>
          {playerData && (
            <YouTube videoId={playerData.videoId} opts={{ playerVars: { autoplay: 1 } }} iframeClassName='w-full aspect-video' />
          )}
          <img
            src={courseData.courseThumbnail}
            alt={courseData.courseTitle}
            style={{
              width: "100%",
              borderRadius: 12,
              boxShadow: "0 2px 8px #0001",
              position: playerData ? "absolute" : "static",
              top: 0,
              left: 0,
              opacity: playerData ? 0.3 : 1,
              zIndex: playerData ? 1 : 2
            }}
          />
        </div>
        <div className='p-5 w-full'>
          <div className='flex items-center gap-2'>   
            <img className='w-3.5' src={assets.time_left_clock_icon} alt="time left clock icon" />
            <p className='text-red-500'><span className='font-medium'>5 days </span> left at this price!</p>
          </div>

          <div className='flex gap-3 items-center pt-2'>
            <p className='text-gray-800 md:text-4xl text-2xl font-semibold'>{currency}{(courseData.coursePrice - courseData.discount * courseData.coursePrice / 100).toFixed(2)}</p>
            <p className='md:text-lg text-gray-500 line-through'>{currency}{courseData.coursePrice}</p>
            <p className='md:text-lg text-gray-500'>{courseData.discount}% off</p>
          </div>

          <div className='flex items-center text-sm md:text-default gap-4 pt-2 md:pt-4 text-gray-500'>
            <div className='flex items-center gap-1'>
              <img src={assets.star} alt="star icon" />
              <p>{calculateRating(courseData)}</p>
            </div>

            <div className='h-4 w-px bg-gray-500/40'></div>

            <div className='flex items-center gap-1'>
              <img src={assets.time_clock_icon} alt="clock icon" />
              <p>{calculateCourseDuration(courseData)}</p>
            </div>

            <div className='h-4 w-px bg-gray-500/40'></div>

            <div className='flex items-center gap-1'>
              <img src={assets.lesson_icon} alt="clock icon" />
              <p>{calculateNoOfLectures(courseData)} lessons</p>
            </div>
          </div>

          <button onClick={enrolledCourses} className='md:mt-6 mt-4 w-full py-3 rounded bg-blue-600 text-white font-medium'>
            {isAlreadyEnrolled ? 'Already Enrolled' : 'Enroll Now'}</button>

          <div className='pt-6'>
            <p className='md:text-xl text-lg font-medium text-gray-800'>What's in the course?</p>
            <ul className='ml-4 pt-2 text-sm md:text-default list-disc text-gray-500'>
              <li>Lifetime access with free updates.</li>
              <li>Step-by-step, hands-on project guidance.</li>
              <li>Downloadable resources and source code.</li>
              <li>Quizzes to test your knowledge.</li>
              <li>Certificate of completion.</li>
            </ul>
          </div>

        </div>
      </div>
    </div>
    <Footer />
    </>
  )
}

export default CourseDetails
