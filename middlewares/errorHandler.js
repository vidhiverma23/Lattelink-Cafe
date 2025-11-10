// Error Handler Middleware to catch and respond to errors
const errorHandler = (err, req, res, next) => {
    console.error(err.stack) // Log the error stack to the console for debugging
    
    // Check if the request accepts HTML
    if (req.accepts('html')) {
        // Render the error view for HTML requests
        return res.status(500).render('error', {
            error: err.message || 'Internal Server Error'
        });
    } else {
        // Send a JSON response for API requests
        return res.status(500).send({
            error: 'Something went wrong!',
            message: err.message || 'Internal Server Error' // Include error message if available
        });
    }
}

module.exports = errorHandler
