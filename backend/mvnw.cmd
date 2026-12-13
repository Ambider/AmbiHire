@echo off
setlocal
set MAVEN_VERSION=3.10.2
if "%MAVEN_HOME%"=="" set MAVEN_HOME=%USERPROFILE%\.m2\wrapper\dists\apache-maven-%MAVEN_VERSION%
if exist "%MAVEN_HOME%\bin\mvn.cmd" goto runmaven
set DIST_DIR=%USERPROFILE%\.m2\wrapper\dists
set ZIP=%DIST_DIR%\apache-maven-%MAVEN_VERSION%.zip
if not exist "%DIST_DIR%" mkdir "%DIST_DIR%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -Uri 'https://dlcdn.apache.org/maven/maven-3/%MAVEN_VERSION%/binaries/apache-maven-%MAVEN_VERSION%-bin.zip' -OutFile '%ZIP%'"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Force '%ZIP%' '%DIST_DIR%'"
move "%DIST_DIR%\apache-maven-%MAVEN_VERSION%" "%MAVEN_HOME%" >nul
:runmaven
call "%MAVEN_HOME%\bin\mvn.cmd" -f "%~dp0pom.xml" %*
endlocal
