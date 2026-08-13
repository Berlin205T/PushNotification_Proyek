module.exports = {
    apps: [{
        name: 'manadopost-backend',
        script: 'dist/server.js',
        //bilang pa PM2 redirect samua dari stdout k sini
        out_file: '/var/log/manadopost-backend.log',
        //bilang pa PM2 torang nda mo pisah antara error logs dgn standard logs
        error_file: '/var/log/manadopost-backend.log',
        //merge_logs supaya depe urutan ta pertahankan
        merge_logs: true,
        //krna pino logger yang mo handle depe formatting
        //torang taru string kosong supaya PM2 nda tempel dorang pe formatting
        //sndiri
        log_date_format: '',
    }]
}