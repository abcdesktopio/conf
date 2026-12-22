// Imports 
const fs = require('fs').promises;
const webdriver = require('selenium-webdriver');
const Chrome = require('selenium-webdriver/chrome');
// Chrome driver options
const options = new Chrome.Options();
options.addArguments("--headless");
options.addArguments('--no-sandbox');
options.setBinaryPath('/opt/google/chrome/google-chrome');

// parsing command line arguments to retrieve the URL to test
const args = process.argv.slice(2);
const getArg = (name) => {
  const arg = args.find(arg => arg.startsWith(`--${name}=`));
  return arg ? arg.split('=')[1] : null;
};

const URL =  process.env.URL || getArg('url');
const VERSION =  process.env.VERSION || getArg('version');

if (!URL) {
  throw new Error('Missing required --url= argument');
}
if (!VERSION) {
  throw new Error('Missing required --version= argument');
}

console.log(`Testing URL: ${URL}`);
console.log(`Testing VERSION: ${VERSION}`);

describe('abcdesktop services tests', function(){
  var driver;
  
  beforeAll(async function(){
    // create Chrome driver with specified options 
    driver =  await new webdriver.Builder().forBrowser(webdriver.Browser.CHROME).setChromeOptions(options).build();

    // set up size of the driver window
    await driver.manage().window().setRect({ width: 1400, height: 768 });
  }, 30000);

  afterAll(async function(){
    await driver.quit();
  });

    it("connect to abcdesktop", function(){
      driver.get(`${URL}`);
    })

    it("the login page should be visible", async function(){
      // get login screen element 
      let loginScreen = await driver.findElement(webdriver.By.id("loginScreen"));

      // wait for the page tu fully loaded
      await driver.wait(webdriver.until.elementIsVisible(loginScreen), 300000);

      // check that login screen is not hidden
      await loginScreen.getAttribute("class").then(function(className){
        expect(className.includes("hide")).toBe(false);
      });
      
      
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/login-page.png', encodedString, 'base64');
    }, 300000)

    it('click on connect with empty user field, should display "user can not be an empty string', async function(){
      // get password field, connect button and connection status text element
      let pwd = await driver.findElement(webdriver.By.id("ADpassword"));
      let connect_button = await driver.findElement(webdriver.By.id("connectAD"));
      let status_text = await driver.findElement(webdriver.By.id("statusText"));

      // try to login with only a password
      await pwd.sendKeys("toto");
      await connect_button.click();
      await new Promise((r) => setTimeout(r, 1000));
      await status_text.getText().then(function(text){
        expect(text).toBe("user can not be an empty string");
      });

      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/login-page-no-user.png', encodedString, 'base64');
    })

    it('click on connect with empty password field, should display "password can not be an empty string', async function(){
      await driver.navigate().refresh();
      // get username field, connect button and connection status text element
      let login = await driver.findElement(webdriver.By.id("cuid"));
      let connect_button = await driver.findElement(webdriver.By.id("connectAD"));
      let status_text = await driver.findElement(webdriver.By.id("statusText"));

      // try to login with only a username
      await login.sendKeys("toto");
      await connect_button.click();
      await new Promise((r) => setTimeout(r, 1000));
      await status_text.getText().then(function(text){
        expect(text).toBe("password can not be an empty string");
      });

      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/login-page-no-pwd.png', encodedString, 'base64');
    })

    it("try to login with bad creditentials", async function(){
      await driver.navigate().refresh();

      // get username field, password field, connect button and connection status text element
      let login = await driver.findElement(webdriver.By.id("cuid"));
      let pwd = await driver.findElement(webdriver.By.id("ADpassword"));
      let connect_button = await driver.findElement(webdriver.By.id("connectAD"));
      let status_text = await driver.findElement(webdriver.By.id("statusText"));

      // try to login with bad creditentials
      await login.sendKeys("toto");
      await pwd.sendKeys("toto");
      await connect_button.click();
      await new Promise((r) => setTimeout(r, 1000));
      await status_text.getText().then(function(text){
        expect(text).toBe("invalidCredentials");
      });
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/login-page-bad-creditentials.png', encodedString, 'base64');
    })

    it("login as fry", async function(){
      await driver.navigate().refresh();

      // get username field, password field, connect button and connection status text element
      let login = await driver.findElement(webdriver.By.id("cuid"));
      let pwd = await driver.findElement(webdriver.By.id("ADpassword"));
      let connect_button = await driver.findElement(webdriver.By.id("connectAD"));
      let loginScreen = await driver.findElement(webdriver.By.id("loginScreen"));

      // login with fry account
      await login.sendKeys("Philip J. Fry");
      await pwd.sendKeys("fry");
      await connect_button.click();
      await driver.wait(webdriver.until.elementIsNotVisible(loginScreen), 300000);
      await loginScreen.getAttribute("class").then(function(className){
        expect(className.includes("hide")).toBe(true);
      });
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop.png', encodedString, 'base64');
    }, 300000)

    it("open menu", async function(){
      let notification1 = await driver.findElement(webdriver.By.id("notification1"));
      await driver.wait(webdriver.until.elementIsNotVisible(notification1), 20000);
      
      // get login screen element 
      let noVNC_canvas = await driver.findElement(webdriver.By.id("noVNC_canvas"));
      // wait for the noVNC_canvas fully loaded
      await driver.wait(webdriver.until.elementIsVisible(noVNC_canvas), 20000);
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-noVNC_canvas.png', encodedString, 'base64');
      // console.log(' noVNC_canvas fully loaded '); 

      let abcdesktop_control_bar_handle = await driver.findElement(webdriver.By.id("abcdesktop_control_bar_handle"));
      await driver.wait(webdriver.until.elementIsVisible(abcdesktop_control_bar_handle), 20000);
      await abcdesktop_control_bar_handle.click();
      encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-abcdesktop_control_bar_handle.png', encodedString, 'base64');
      // console.log(' abcdesktop_control_bar_handle fully loaded ');
       
      let name = await driver.findElement(webdriver.By.id("name"));
      await driver.wait(webdriver.until.elementIsVisible(name), 20000);
      // wait for the menu to be open before taking screenshot
      await name.click();
      await new Promise((r) => setTimeout(r, 2000));
      encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-name.png', encodedString, 'base64');
      // console.log(' name fully loaded ');

    }, 30000);

    it("open appstore", async function(){
      // get applications button element
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-before-appstore.png', encodedString, 'base64');
      // wait for the application menu to be dynamicaly created
      let appstore = await driver.findElement(webdriver.By.id("appstore"));
      await driver.wait(webdriver.until.elementIsVisible(appstore,20000));
      await appstore.click();
      
      let applicationsname = await driver.findElement(webdriver.By.id("applications-name"));
      await driver.wait(webdriver.until.elementIsVisible(applicationsname,20000));
      encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-after-appstore.png', encodedString, 'base64');
    }, 30000)


    it("start firefox", async function(){
      // get firefox icon element
      let firefox = await driver.findElement(webdriver.By.id(`ghcr.io/abcdesktopio/firefox.d:${VERSION}`)); 
      await firefox.click();
      let applicationstatus = await driver.findElement(webdriver.By.id("applicationstatus"));
      // await driver.wait(webdriver.until.elementIsVisible(applicationstatus), 3000);
      // web wait for two minutes to pull firefox image
      // and start the application 
      await new Promise((r) => setTimeout(r, 120000));
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-firefox.png', encodedString, 'base64');
    }, 150000)


    it("open logout modal", async function(){
      let abcdesktop_control_bar_handle = await driver.findElement(webdriver.By.id("abcdesktop_control_bar_handle"));
      await driver.wait(webdriver.until.elementIsVisible(abcdesktop_control_bar_handle), 20000);
      await abcdesktop_control_bar_handle.click();
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-abcdesktop_control_bar_handle_logout.png', encodedString, 'base64');
      // console.log(' abcdesktop_control_bar_handle fully loaded ');

      // get logout modal element
      let logout_modal_button = await driver.findElement(webdriver.By.id("logout"));
      await driver.wait(webdriver.until.elementIsVisible(logout_modal_button), 20000);
      await logout_modal_button.click();

      let logoff_button = await driver.findElement(webdriver.By.className("btn button-log-off")); 
      await driver.wait(webdriver.until.elementIsVisible(logoff_button), 300000);
      encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/fry-desktop-logout-modal-open.png', encodedString, 'base64');
    }, 300000)

    it("perform logoff", async function(){
      // get logoff button 
      let logoff_button = await driver.findElement(webdriver.By.className("btn button-log-off")); 

      // disconnect from the session and take a screenshot
      await logoff_button.click();
      await driver.navigate().refresh();
      let encodedString = await driver.takeScreenshot();
      await fs.writeFile('./screens/login-page-after-logoff.png', encodedString, 'base64');
    }, 300000)

});
