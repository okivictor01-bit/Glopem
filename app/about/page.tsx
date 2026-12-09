import churchConfig from "@/church.config";

export default function AboutPage() {
  return (
    <div className="max-w-2xl grid gap-14">
      <header>
        <p
          className="text-sm font-medium tracking-widest uppercase mb-2"
          style={{ color: churchConfig.theme.secondaryColor }}
        >
          About Us
        </p>
        <h1 className="text-4xl">{churchConfig.name}</h1>
      </header>

      {/* MISSION */}
      <section
        className="pl-6 py-2"
        style={{ borderLeft: `3px solid ${churchConfig.theme.secondaryColor}` }}
      >
        <h2 className="text-2xl mb-4">Our Mission</h2>
        <p className="text-lg leading-relaxed text-gray-700">
          To bring people to Christ, train and nurture them to become faithful
          members, to minister to their needs spiritually, financially,
          psychologically and materially, so that they may show forth the
          praise of Him that calls them to His marvellous light.
        </p>
      </section>

      {/* HISTORY */}
      <section>
        <h2 className="text-2xl mb-6">Our Story</h2>
        <div className="grid gap-5 text-lg leading-relaxed text-gray-700">
          <p>
            Glorious Pentecostal Church was officially inaugurated on Saturday,
            2nd December 1995, by Rev. D.G. Akinnusimi of City of Faith Bible
            Church.
          </p>
          <p>
            The prophecy concerning the name and the establishment of the
            church was given after 3 days of fasting on the mountain by Prophet
            Elijah from Ibadan. It took a period of eight years before the
            inauguration. During the prayer session, the name of the church
            was given through prophecy. While the prophecy was going on, the
            name of the church was mentioned and it was quickly written down.
            It was when the calling became more pronounced that I had to
            resign from my place of work to start the church.
          </p>
          <p>
            Until my resignation, I was working with International Plaints for
            West Africa in Ikeja, Lagos, Nigeria, as Accounts Supervisor.
          </p>
          <p>
            The church was originally started by members of my immediate
            family before members began to troop in.
          </p>
          <p>
            In the year 2008, the church was registered by CAC as Glorious
            Pentecostal Evangelistic Ministry.
          </p>
          <p>
            Today, by the grace of God, we have 3 branches and our membership
            is up to 400.
          </p>
        </div>
      </section>

      {/* QUICK FACTS */}
      <section
        className="-mx-4 px-4 py-10 grid grid-cols-3 gap-4 text-center text-white"
        style={{ backgroundColor: churchConfig.theme.primaryColor }}
      >
        <div>
          <p
            className="font-serif text-4xl"
            style={{ color: churchConfig.theme.secondaryColor }}
          >
            1995
          </p>
          <p className="text-sm text-white/80 mt-1">Inaugurated</p>
        </div>
        <div>
          <p
            className="font-serif text-4xl"
            style={{ color: churchConfig.theme.secondaryColor }}
          >
            3
          </p>
          <p className="text-sm text-white/80 mt-1">Branches</p>
        </div>
        <div>
          <p
            className="font-serif text-4xl"
            style={{ color: churchConfig.theme.secondaryColor }}
          >
            400+
          </p>
          <p className="text-sm text-white/80 mt-1">Members</p>
        </div>
      </section>
    </div>
  );
}
