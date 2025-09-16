(function(){
	// Central student data registry
	// Each record should match the authenticated user id from auth/store
	// Images are stored under src/student-data/img/
	window.studentData = [
		{
			id: 'student1',
			username: 'Student User',
			rollNo: '23',
			className: 'Grade 10A',
			photo: 'src/student-data/img/student1.png',
			attendance: '95%',
			performance: 'A',
			medical: {
				bloodGroup: 'O+',
				allergies: 'None',
				conditions: '—',
				emergencyContact: '+1 555-123-4567',
				physician: 'Dr. Adams',
				lastCheckup: '2025-06-15'
			}
		},
		{
			id: 'student2',
			username: 'Alex Green',
			rollNo: '07',
			className: 'Grade 9B',
			photo: 'src/student-data/img/student2.jpg',
			attendance: '92%',
			performance: 'B+',
			medical: {
				bloodGroup: 'A-',
				allergies: 'Peanuts',
				conditions: 'Asthma',
				emergencyContact: '+1 555-222-3344',
				physician: 'Dr. Lin',
				lastCheckup: '2025-05-20'
			}
		}
	];
})();
